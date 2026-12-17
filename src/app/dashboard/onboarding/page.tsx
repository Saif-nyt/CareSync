import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";

export const metadata = {
  title: "Account setup",
  description: "Complete practitioner onboarding or request provider access.",
};

export default function OnboardingPage() {
  return <OnboardingFlow />;
}
