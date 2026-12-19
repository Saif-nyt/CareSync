import { AssistantChat } from "@/components/assistant/assistant-chat";

export const metadata = {
  title: "AI Health Assistant",
  description:
    "Ask CareSync's AI Health Assistant general health questions and get plain-language guidance. Not a diagnosis or a substitute for a doctor.",
};

export default function AssistantPage() {
  return <AssistantChat />;
}
