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

export async function fetchProfile() {
  const { data, error } = await db()
    .from("user_profile")
    .select("*")
    .limit(1)
    .maybeSingle<UserProfileRow>();
  if (error) throw error;
  return { id: String(data?.id ?? "1"), totalPoints: data?.total_points ?? 0 };
}

export async function updateProfilePoints(totalPoints: number, id: string) {
  const { data, error } = await db()
    .from("user_profile")
    .upsert({ id, total_points: totalPoints })
    .select("*")
    .single<UserProfileRow>();
  if (error) throw error;
  return { id: String(data.id), totalPoints: data.total_points };
}

export async function fetchTasksByDate(date: string, end = date) {
  const { data, error } = await db()
    .from("tasks")
    .select("*")
    .gte("date", date)
    .lte("date", end)
    .order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => mapTask(row as TaskRow));
}

export async function insertTask(input: Omit<TaskRecord, "id">) {
  const { data, error } = await db()
    .from("tasks")
    .insert({
      title: input.title,
      type: input.groupId,
      status: input.checked ? "completed" : "pending",
      points: input.points,
      date: input.date,
    })
    .select("*")
    .single<TaskRow>();
  if (error) throw error;
  return mapTask(data);
}

export async function updateTaskStatus(id: string, checked: boolean) {
  const { data, error } = await db()
    .from("tasks")
    .update({ status: checked ? "completed" : "pending" })
    .eq("id", id)
    .select("*")
    .single<TaskRow>();
  if (error) throw error;
  return mapTask(data);
}

export async function deleteTask(id: string) {
  const { error } = await db().from("tasks").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchTimeBlocksByDate(date: string, end = date) {
  const { data, error } = await db()
    .from("time_blocks")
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
    .from("time_blocks")
    .insert({
      start_time: input.startTime,
      end_time: input.endTime,
      title: input.title,
      status: input.completed ? "completed" : "pending",
      category: input.category ?? null,
      points: input.points,
      date: input.date,
    })
    .select("*")
    .single<TimeBlockRow>();
  if (error) throw error;
  return mapTimeBlock(data);
}

export async function updateTimeBlockStatus(id: string, completed: boolean) {
  const { data, error } = await db()
    .from("time_blocks")
    .update({ status: completed ? "completed" : "pending" })
    .eq("id", id)
    .select("*")
    .single<TimeBlockRow>();
  if (error) throw error;
  return mapTimeBlock(data);
}

export async function deleteTimeBlock(id: string) {
  const { error } = await db().from("time_blocks").delete().eq("id", id);
  if (error) throw error;
}

let legacyReflections = false;

export async function fetchReflections() {
  const { data, error } = await db()
    .from("reflections")
    .select("*")
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false });
  if (error) throw error;
  if (data?.length) {
    legacyReflections = !["parent_id", "reflection_type", "chat_history"].every(
      (key) => key in data[0],
    );
  }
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

  const save = (row: Partial<ReflectionRow>) =>
    db().from("reflections").insert(row).select("*").single<ReflectionRow>();

  // An empty table provides no column names. Retry only on a missing-column error.
  let result = legacyReflections ? null : await save(payload);
  if (result?.error) {
    const { code, message } = result.error;
    if (
      !["PGRST204", "42703"].includes(code) ||
      !["parent_id", "chat_history", "reflection_type"].some((key) =>
        message.includes(key),
      )
    ) {
      throw result.error;
    }
    legacyReflections = true;
  }
  if (!result || result.error) {
    const response =
      payload.reflection_type === "daily"
        ? input.aiResponse
        : legacyPrefix +
          JSON.stringify({
            ai_response: payload.ai_response,
            parent_id: payload.parent_id,
            reflection_type: payload.reflection_type,
            chat_history: payload.chat_history ?? [],
          });
    result = await save({
      content: input.content,
      emoji: input.emoji,
      ai_response: response,
      date: input.date,
    });
  }
  const { data, error } = result;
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
  const { error } = await db().from("reflections").delete().in("id", ids);
  if (error) throw error;
}
