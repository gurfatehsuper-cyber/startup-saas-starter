import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import type { ChatStatus } from "ai";
import { Trash2 } from "lucide-react";
import { Suspense, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Message, MessageContent, MessageResponse } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputFooter,
  PromptInputSubmit,
  PromptInputTextarea,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { EmptyProperties } from "@/components/empty-properties";
import { LogoMark } from "@/components/logo";
import { PageError, PageNotFound } from "@/components/page-states";
import { PlanGate } from "@/components/plan-gate";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { clearAssistantMessages } from "@/lib/assistant.functions";
import type { AssistantMessage } from "@/lib/assistant-schema";
import { appHead } from "@/lib/head";
import { canUse } from "@/lib/plans";
import type { SavedProperty } from "@/lib/property-schema";
import { assistantMessagesQuery, billingQuery, propertiesQuery } from "@/lib/queries";

export const Route = createFileRoute("/_authenticated/assistant")({
  validateSearch: (search: Record<string, unknown>): { id?: string } => {
    const id = search["id"];
    return typeof id === "string" && id.length > 0 ? { id } : {};
  },
  loaderDeps: ({ search }) => ({ id: search.id ?? "" }),
  head: () =>
    appHead(
      "AI Assistant",
      "Ask EstateIQ Analyst about a saved property, with a private conversation saved to your account.",
    ),
  loader: async ({ context, deps }) => {
    const [properties, billing] = await Promise.all([
      context.queryClient.ensureQueryData(propertiesQuery),
      context.queryClient.ensureQueryData(billingQuery),
    ]);
    const property = properties.find((item) => item.id === deps.id) ?? properties[0];
    if (property && canUse(billing.plan, "aiAssistant")) {
      await context.queryClient.ensureQueryData(assistantMessagesQuery(property.id));
    }
  },
  errorComponent: PageError,
  notFoundComponent: PageNotFound,
  component: GatedAssistant,
});

function GatedAssistant() {
  return (
    <PlanGate feature="aiAssistant">
      <AssistantPage />
    </PlanGate>
  );
}

function AssistantPage() {
  const { data: properties } = useSuspenseQuery(propertiesQuery);
  const { id } = Route.useSearch();
  const navigate = Route.useNavigate();
  const property = properties.find((item) => item.id === id) ?? properties[0];

  if (!property) {
    return (
      <div className="animate-rise">
        <h1 className="text-3xl font-semibold">AI Assistant</h1>
        <EmptyProperties
          title="Save a property first"
          text="EstateIQ Analyst answers questions about a property you have saved."
        />
      </div>
    );
  }

  return (
    <div className="animate-rise">
      <div className="flex items-start gap-3">
        <LogoMark className="mt-1 size-10" />
        <div>
          <h1 className="text-3xl font-semibold">EstateIQ Analyst</h1>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Ask follow-up questions about a saved property. One continuing conversation is saved
            privately per property.
          </p>
        </div>
      </div>

      <div className="mt-7 grid max-w-xl gap-2">
        <Label htmlFor="assistant-property">Property</Label>
        <Select
          value={property.id}
          onValueChange={(value) =>
            void navigate({ to: ".", search: { id: value }, replace: true })
          }
        >
          <SelectTrigger id="assistant-property" className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {properties.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Suspense
        fallback={
          <p role="status" className="mt-8 text-sm text-muted-foreground">
            Loading your conversation…
          </p>
        }
      >
        <AssistantConversation key={property.id} property={property} />
      </Suspense>
    </div>
  );
}

const suggestions = [
  "What are the biggest financial risks in this property?",
  "Explain my cash-on-cash return in plain English.",
  "What should I verify before making an offer?",
];

function AssistantConversation({ property }: { property: SavedProperty }) {
  const { data: savedMessages } = useSuspenseQuery(assistantMessagesQuery(property.id));
  const [messages, setMessages] = useState<AssistantMessage[]>(savedMessages);
  const [status, setStatus] = useState<ChatStatus>("ready");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const queryClient = useQueryClient();
  const clear = useServerFn(clearAssistantMessages);
  const generating = status === "submitted" || status === "streaming";

  useEffect(() => setMessages(savedMessages), [savedMessages]);
  useEffect(() => {
    if (status === "ready") textareaRef.current?.focus();
  }, [status]);

  const clearMutation = useMutation({
    mutationFn: () => clear({ data: { propertyId: property.id } }),
    onSuccess: async () => {
      setMessages([]);
      await queryClient.invalidateQueries({ queryKey: ["assistant", property.id] });
      toast.success("Conversation cleared");
      textareaRef.current?.focus();
    },
    onError: () => toast.error("Could not clear this conversation"),
  });

  async function ask({ text }: PromptInputMessage) {
    const question = text.trim();
    if (!question || generating || abortRef.current) return;
    if (question.length > 4000) {
      toast.error("Keep your question under 4,000 characters");
      return;
    }

    const userMessage: AssistantMessage = {
      id: crypto.randomUUID(),
      role: "user",
      parts: [{ type: "text", text: question }],
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, userMessage]);
    setStatus("submitted");
    textareaRef.current?.focus();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) throw new Error("Your session has expired. Sign in again.");
      const response = await fetch("/api/assistant", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ propertyId: property.id, question }),
        signal: controller.signal,
      });
      if (!response.ok) {
        const body = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? "The assistant could not answer. Please try again.");
      }
      if (!response.body) throw new Error("The assistant returned an empty answer.");

      const assistantId = crypto.randomUUID();
      let started = false;
      const append = (chunk: string) => {
        if (!chunk) return;
        if (!started) {
          started = true;
          setMessages((current) => [
            ...current,
            {
              id: assistantId,
              role: "assistant",
              parts: [{ type: "text", text: chunk }],
              createdAt: new Date().toISOString(),
            },
          ]);
          setStatus("streaming");
          return;
        }
        setMessages((current) =>
          current.map((message) =>
            message.id === assistantId
              ? {
                  ...message,
                  parts: message.parts.map((part) => ({ ...part, text: part.text + chunk })),
                }
              : message,
          ),
        );
      };

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        append(decoder.decode(value, { stream: true }));
      }
      append(decoder.decode());
      if (!started) throw new Error("The assistant returned an empty answer.");
      setStatus("ready");
      await queryClient.invalidateQueries({ queryKey: ["assistant", property.id] });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        toast("Stopped. Any received text stays here; the answer may still finish on the server.");
      } else {
        toast.error(
          error instanceof Error
            ? error.message
            : "The assistant could not answer. Please try again.",
        );
      }
      setStatus("ready");
      await queryClient.invalidateQueries({ queryKey: ["assistant", property.id] });
    } finally {
      abortRef.current = null;
      setStatus("ready");
    }
  }

  return (
    <section
      aria-label={`Conversation about ${property.name}`}
      className="mt-6 overflow-hidden rounded-xl border border-border bg-card shadow-card"
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold">{property.name}</h2>
          <p className="text-xs text-muted-foreground">
            Saved to your account · only you can see it
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          disabled={generating || messages.length === 0 || clearMutation.isPending}
          onClick={() => {
            if (window.confirm("Clear this property's whole AI conversation?"))
              clearMutation.mutate();
          }}
        >
          <Trash2 /> {clearMutation.isPending ? "Clearing…" : "Clear"}
        </Button>
      </div>

      <Conversation className="h-[52vh] min-h-[380px]">
        <ConversationContent className="mx-auto max-w-3xl">
          {messages.length === 0 ? (
            <ConversationEmptyState
              icon={<LogoMark className="size-12" />}
              title="Ask EstateIQ Analyst"
              description="Answers use this property's saved entries and EstateIQ's calculations, not outside market data."
            >
              <div className="mt-4 grid w-full max-w-md gap-2">
                {suggestions.map((suggestion) => (
                  <Button
                    key={suggestion}
                    variant="outline"
                    size="sm"
                    disabled={generating}
                    onClick={() => void ask({ text: suggestion, files: [] })}
                  >
                    {suggestion}
                  </Button>
                ))}
              </div>
            </ConversationEmptyState>
          ) : (
            messages.map((message) => (
              <Message key={message.id} from={message.role}>
                <MessageContent
                  className={
                    message.role === "user"
                      ? "group-[.is-user]:bg-navy group-[.is-user]:text-navy-foreground"
                      : ""
                  }
                >
                  {message.parts.map((part, index) => (
                    <MessageResponse key={`${message.id}-${index}`}>{part.text}</MessageResponse>
                  ))}
                </MessageContent>
              </Message>
            ))
          )}
          {status === "submitted" && (
            <Message from="assistant">
              <MessageContent>
                <Shimmer>Thinking about your property...</Shimmer>
              </MessageContent>
            </Message>
          )}
        </ConversationContent>
        <ConversationScrollButton />
      </Conversation>

      <div className="border-t border-border p-3">
        <PromptInput onSubmit={(message) => void ask(message)}>
          <PromptInputTextarea
            ref={textareaRef}
            aria-label="Ask about this property"
            placeholder="Ask about this property's numbers, risks or next checks…"
            maxLength={4000}
          />
          <PromptInputFooter className="justify-end">
            <PromptInputSubmit
              status={status}
              onStop={() => abortRef.current?.abort()}
              className="mb-1 mr-1 bg-emerald text-emerald-foreground hover:bg-emerald/90"
            />
          </PromptInputFooter>
        </PromptInput>
        <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
          AI can be wrong and cannot inspect the property or predict markets. Figures come from your
          saved entries; this is not financial advice.
        </p>
      </div>
    </section>
  );
}
