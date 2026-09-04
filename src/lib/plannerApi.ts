import { supabase } from "@/lib/supabase";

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
  title: string;
  start_time: string;
  end_time: string;
  category: string;
  status: string;
  points: number;
  date: string;
};

export type ReflectionRow = {
  id: string | number;
  content: string;
  emoji: string;
  ai_response: string | null;
  date: string;
};

export type ProfileRow = {
  id: string | number;
  total_points: number;
};

export type TaskRecord = {
  id: string;
  groupId: string;
  title: string;
  checked: boolean;
  points: number;
  date: string;
};

export type TimeBlockRecord = {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  category: string;
  status: "pending" | "completed";
  points: number;
  date: string;
};

export type ReflectionRecord = {
  id: string;
  content: string;
  emoji: string;
  aiResponse: string;
  date: string;
};

export async function fetchTasksByDate(date: string) {
  const { data, error } = await supabase.from("tasks").select("*").eq("date", date).order("id", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({ id: String(row.id), groupId: row.type, title: row.title, checked: row.status === "completed", points: row.points, date: row.date })) as TaskRecord[];
}

export async function insertTask(input: Omit<TaskRecord, "id" | "checked">) {
  const { data, error } = await supabase
    .from("tasks")
    .insert({ title: input.title, type: input.groupId, status: "pending", points: input.points, date: input.date })
    .select("*")
    .single();
  if (error) throw error;
  return { id: String(data.id), groupId: data.type, title: data.title, checked: data.status === "completed", points: data.points, date: data.date } as TaskRecord;
}

export async function updateTaskStatus(id: string, checked: boolean) {
  const { data, error } = await supabase.from("tasks").update({ status: checked ? "completed" : "pending" }).eq("id", id).select("*").single();
  if (error) throw error;
  return { id: String(data.id), groupId: data.type, title: data.title, checked: data.status === "completed", points: data.points, date: data.date } as TaskRecord;
}

export async function deleteTask(id: string) {
  const { error } = await supabase.from("tasks").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchTimeBlocksByDate(date: string) {
  const { data, error } = await supabase.from("time_blocks").select("*").eq("date", date).order("start_time", { ascending: true });
  if (error) throw error;
  return (data ?? []).map((row) => ({ id: String(row.id), title: row.title, startTime: row.start_time, endTime: row.end_time, category: row.category, status: row.status === "completed" ? "completed" : "pending", points: row.points, date: row.date })) as TimeBlockRecord[];
}

export async function insertTimeBlock(input: Omit<TimeBlockRecord, "id">) {
  const { data, error } = await supabase
    .from("time_blocks")
    .insert({ title: input.title, start_time: input.startTime, end_time: input.endTime, category: input.category, status: input.status, points: input.points, date: input.date })
    .select("*")
    .single();
  if (error) throw error;
  return { id: String(data.id), title: data.title, startTime: data.start_time, endTime: data.end_time, category: data.category, status: data.status === "completed" ? "completed" : "pending", points: data.points, date: data.date } as TimeBlockRecord;
}

export async function updateTimeBlockStatus(id: string, status: "pending" | "completed") {
  const { data, error } = await supabase.from("time_blocks").update({ status }).eq("id", id).select("*").single();
  if (error) throw error;
  return { id: String(data.id), title: data.title, startTime: data.start_time, endTime: data.end_time, category: data.category, status: data.status === "completed" ? "completed" : "pending", points: data.points, date: data.date } as TimeBlockRecord;
}

export async function deleteTimeBlock(id: string) {
  const { error } = await supabase.from("time_blocks").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchReflections() {
  const { data, error } = await supabase.from("reflections").select("*").order("date", { ascending: false }).order("id", { ascending: false });
  if (error) throw error;
  return (data ?? []).map((row) => ({ id: String(row.id), content: row.content, emoji: row.emoji, aiResponse: row.ai_response ?? "", date: row.date })) as ReflectionRecord[];
}

export async function insertReflection(input: Omit<ReflectionRecord, "id" | "aiResponse">) {
  const { data, error } = await supabase.from("reflections").insert({ content: input.content, emoji: input.emoji, ai_response: "", date: input.date }).select("*").single();
  if (error) throw error;
  return { id: String(data.id), content: data.content, emoji: data.emoji, aiResponse: data.ai_response ?? "", date: data.date } as ReflectionRecord;
}

export async function insertReflectionWithResponse(input: Omit<ReflectionRecord, "id">) {
  const { data, error } = await supabase
    .from("reflections")
    .insert({ content: input.content, emoji: input.emoji, ai_response: input.aiResponse, date: input.date })
    .select("*")
    .single();
  if (error) throw error;
  return { id: String(data.id), content: data.content, emoji: data.emoji, aiResponse: data.ai_response ?? "", date: data.date } as ReflectionRecord;
}

export async function updateReflectionResponse(id: string, aiResponse: string) {
  const { data, error } = await supabase.from("reflections").update({ ai_response: aiResponse }).eq("id", id).select("*").single();
  if (error) throw error;
  return { id: String(data.id), content: data.content, emoji: data.emoji, aiResponse: data.ai_response ?? "", date: data.date } as ReflectionRecord;
}

export async function deleteReflection(id: string) {
  const { error } = await supabase.from("reflections").delete().eq("id", id);
  if (error) throw error;
}

export async function fetchProfile() {
  const { data, error } = await supabase.from("user_profile").select("*").maybeSingle();
  if (error) throw error;
  if (data) return { id: String(data.id), totalPoints: data.total_points };

  const created = await supabase.from("user_profile").insert({ total_points: 0 }).select("*").single();
  if (created.error) throw created.error;
  return { id: String(created.data.id), totalPoints: created.data.total_points };
}

export async function updateProfilePoints(id: string, totalPoints: number) {
  const { data, error } = await supabase.from("user_profile").update({ total_points: totalPoints }).eq("id", id).select("*").single();
  if (error) throw error;
  return { id: String(data.id), totalPoints: data.total_points };
}