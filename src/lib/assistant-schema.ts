export interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  parts: { type: "text"; text: string }[];
  createdAt: string;
}

export interface AssistantProperty {
  id: string;
  name: string;
}
