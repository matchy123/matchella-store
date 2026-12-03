import LoginForm from "@/components/forms/LoginForm";
import { googleConfigured } from "@/server/google";
import { emailConfigured } from "@/server/email";

const ERRORS: Record<string, string> = {
    "google-cancelled": "Google sign-in was cancelled.",
    "google-failed": "Google sign-in didn't work. Please try again.",
    "google-unavailable": "Google sign-in isn't available right now.",
};

export const dynamic = "force-dynamic";

const SignInPage = ({ searchParams }: { searchParams: { error?: string } }) => {
    return <LoginForm googleEnabled={googleConfigured()} emailEnabled={emailConfigured()} notice={ERRORS[searchParams.error ?? ""]} />;
};

export default SignInPage;
