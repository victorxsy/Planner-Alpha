import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const configured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    (process.env.NODE_ENV !== "production" ||
      process.env.NEXT_PUBLIC_PRIVATE_SYNC === "1"),
);
function connect() {
  if (!supabaseUrl || !supabaseAnonKey)
    throw new Error("Missing Supabase configuration");
  return createClient(supabaseUrl, supabaseAnonKey);
}
let client: ReturnType<typeof connect> | undefined;
function db() {
  return (client ??= connect());
}

export type TaskRow = {
  due_date?: string | null;
  id: string | number;
  title: string;
  type: string;
  status: string;
  points: number;
  date: string;
};

export type TimeBlockRow = {
  id: string | number;
  start_time: string;
  end_time: string;
  title: string;
  status: string;
  category: string | null;
  points: number;
  date: string;
};

export type ReflectionChatRow = {
  id: string;
  role: "user" | "assistant";
  content: string;
  created_at?: string;
};

export type ReflectionRow = {
  id: string | number;
  content: string;
  emoji: string;
  ai_response: string | null;
  date: string;
  parent_id?: string | number | null;
  chat_history?: ReflectionChatRow[] | null;
  reflection_type?: "daily" | "follow_up" | "weekly" | null;
  created_at?: string | null;
};

export type UserProfileRow = {
  id: string | number;
  total_points: number;
};

export type TaskRecord = {
  dueDate?: string | null;
  id: string;
  title: string;
  groupId: string;
  checked: boolean;
  points: number;
  date: string;
};

export type TimeBlockRecord = {
  id: string;
  startTime: string;
  endTime: string;
  title: string;
  status: string;
  category?: string;
  completed: boolean;
  points: number;
  date: string;
};

export type ReflectionChatRecord = {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
};

export type ReflectionRecord = {
  id: string;
  content: string;
  emoji: string;
  aiResponse: string;
  date: string;
  parentId?: string | null;
  chatHistory: ReflectionChatRecord[];
  reflectionType: "daily" | "follow_up" | "weekly";
  createdAt: string;
};

function mapTask(row: TaskRow): TaskRecord {
  return {
    id: String(row.id),
    title: row.title,
    groupId: row.type,
    dueDate: row.due_date,
    checked: row.status === "completed",
    points: row.points,
    date: row.date,
  };
}

function mapTimeBlock(row: TimeBlockRow): TimeBlockRecord {
  return {
    id: String(row.id),
    startTime: row.start_time.slice(0, 5),
    endTime: row.end_time.slice(0, 5),
    title: row.title,
    status: row.status,
    category: row.category ?? undefined,
    completed: row.status === "completed",
    points: row.points,
    date: row.date,
  };
}

// Older tables only have a text response column. Preserve conversation metadata
// there for new follow-ups and weekly reports, leaving plain responses untouched.
const legacyPrefix = "planner:conversation:v1:";

function unpackReflection(row: ReflectionRow): ReflectionRow {
  if (!row.ai_response?.startsWith(legacyPrefix)) return row;
  try {
    const value = JSON.parse(row.ai_response.slice(legacyPrefix.length));
    if (
      typeof value.ai_response !== "string" ||
      !["weekly", "follow_up"].includes(value.reflection_type) ||
      !Array.isArray(value.chat_history) ||
      !value.chat_history.every(
        (chat: ReflectionChatRow) =>
          chat &&
          typeof chat.content === "string" &&
          ["user", "assistant"].includes(chat.role),
      )
    ) {
      return row;
    }
    return {
      ...row,
      ai_response: value.ai_response,
      parent_id: value.parent_id,
      chat_history: value.chat_history,
      reflection_type: value.reflection_type,
    };
  } catch {
    return row;
  }
}

function mapReflection(raw: ReflectionRow): ReflectionRecord {
  const row = unpackReflection(raw);
  return {
    id: String(row.id),
    content: row.content,
    emoji: row.emoji,
    aiResponse: row.ai_response ?? "",
    date: row.date,
    parentId: row.parent_id == null ? null : String(row.parent_id),
    chatHistory: (row.chat_history ?? []).map((item, index) => ({
      id: item.id || `${String(row.id)}-${index}`,
      role: item.role,
      content: item.content,
      createdAt: item.created_at ?? row.created_at ?? row.date,
    })),
    reflectionType: row.reflection_type ?? "daily",
    createdAt: row.created_at ?? row.date,
  };
}

function buildFallbackChatHistory(input: {
  content: string;
  aiResponse: string;
  createdAt: string;
}): ReflectionChatRecord[] {
  return [
    {
      id: `user-${input.createdAt}`,
      role: "user",
      content: input.content,
      createdAt: input.createdAt,
    },
    {
      id: `assistant-${input.createdAt}`,
      role: "assistant",
      content: input.aiResponse,
      createdAt: input.createdAt,
    },
  ];
}

export function auth() {
  return db().auth;
}
export async function token() {
  const { data } = await auth().getSession();
  if (!data.session) throw new Error("请重新登录");
  return data.session.access_token;
}
export async function fetchProfile() {
  const init = await db().rpc("planner_init");
  if (init.error) throw init.error;
  const { data, error } = await db()
    .from("planner_profiles")
    .select("*")
    .single<UserProfileRow>();
  if (error) throw error;
  return { id: String(data.id), totalPoints: data.total_points };
}
export async function apply(
  kind: "task" | "block" | "reward",
  id: string,
  action: "completed" | "pending" | "delete" | "redeem",
  request = crypto.randomUUID(),
) {
  const args = { p_kind: kind, p_id: id, p_action: action, p_request: request };
  const send = () => db().rpc("planner_apply", args);
  let result = await send();
  // Retry only ambiguous network failures, always with the original operation key.
  if (result.status === 0) result = await send();
  if (result.error) throw result.error;
  return Number(result.data);
}
export async function rewards() {
  const { data, error } = await db()
    .from("planner_rewards")
    .select("id,name,points")
    .order("points");
  if (error) throw error;
  return data;
}
export async function addReward(name: string, points: number) {
  const { data, error } = await db()
    .from("planner_rewards")
    .insert({ name, points })
    .select("id,name,points")
    .single();
  if (error) throw error;
  return data;
}
export async function removeReward(id: string) {
  const { error } = await db().from("planner_rewards").delete().eq("id", id);
  if (error) throw error;
}
export async function fetchTasksByDate(date: string, end = date) {
  const { data, error } = await db()
    .from("planner_tasks")
    .select("*")
    .gte("date", date)
    .lte("date", end)
    .order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => mapTask(row as TaskRow));
}

export async function insertTask(input: Omit<TaskRecord, "id">) {
  const { data, error } = await db()
    .from("planner_tasks")
    .insert({
      title: input.title,
      type: input.groupId,
      due_date: input.dueDate ?? null,
      points: input.points,
      date: input.date,
    })
    .select("*")
    .single<TaskRow>();
  if (error) throw error;
  return mapTask(data);
}

export async function editTask(item: TaskRecord) {
  const { data, error } = await db()
    .from("planner_tasks")
    .update({ title: item.title, type: item.groupId, due_date: item.dueDate })
    .eq("id", item.id)
    .select("*")
    .single<TaskRow>();
  if (error) throw error;
  return mapTask(data);
}
export async function fetchTimeBlocksByDate(date: string, end = date) {
  const { data, error } = await db()
    .from("planner_blocks")
    .select("*")
    .gte("date", date)
    .lte("date", end)
    .order("start_time", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => mapTimeBlock(row as TimeBlockRow));
}

export async function insertTimeBlock(
  input: Omit<TimeBlockRecord, "id" | "status">,
) {
  const { data, error } = await db()
    .from("planner_blocks")
    .insert({
      start_time: input.startTime,
      end_time: input.endTime,
      title: input.title,

      category: input.category ?? null,
      points: input.points,
      date: input.date,
    })
    .select("*")
    .single<TimeBlockRow>();
  if (error) throw error;
  return mapTimeBlock(data);
}

export async function fetchReflections() {
  const { data, error } = await db()
    .from("planner_notes")
    .select("*")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => {
    const mapped = mapReflection(row as ReflectionRow);
    return mapped.chatHistory.length > 0
      ? mapped
      : {
          ...mapped,
          chatHistory: buildFallbackChatHistory({
            content: mapped.content,
            aiResponse: mapped.aiResponse,
            createdAt: mapped.createdAt,
          }),
        };
  });
}

type ReflectionInsertInput = {
  content: string;
  emoji: string;
  aiResponse: string;
  date: string;
  parentId?: string | null;
  reflectionType?: "daily" | "follow_up" | "weekly";
  chatHistory?: ReflectionChatRecord[];
};

export async function insertReflectionWithResponse(
  input: ReflectionInsertInput,
) {
  const payload = {
    content: input.content,
    emoji: input.emoji,
    ai_response: input.aiResponse,
    date: input.date,
    parent_id: input.parentId ?? null,
    reflection_type: input.reflectionType ?? "daily",
    chat_history:
      input.chatHistory?.map((item) => ({
        id: item.id,
        role: item.role,
        content: item.content,
        created_at: item.createdAt,
      })) ?? null,
  };

  const { data, error } = await db()
    .from("planner_notes")
    .insert(payload)
    .select("*")
    .single<ReflectionRow>();
  if (error) throw error;
  const mapped = mapReflection(data);
  return {
    ...mapped,
    chatHistory:
      mapped.chatHistory.length > 0
        ? mapped.chatHistory
        : input.chatHistory && input.chatHistory.length > 0
          ? input.chatHistory
          : buildFallbackChatHistory({
              content: mapped.content,
              aiResponse: mapped.aiResponse,
              createdAt: mapped.createdAt,
            }),
  };
}

export async function insertFollowUpReflection(
  input: ReflectionInsertInput & { parentId: string },
) {
  return insertReflectionWithResponse({
    ...input,
    reflectionType: "follow_up",
  });
}

export async function deleteReflection(ids: string[]) {
  const { error } = await db().from("planner_notes").delete().in("id", ids);
  if (error) throw error;
}
