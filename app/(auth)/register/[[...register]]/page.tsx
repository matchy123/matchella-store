import RegisterForm from "@/components/forms/RegisterForm";
import { googleConfigured } from "@/server/google";
import { emailConfigured } from "@/server/email";

export const dynamic = "force-dynamic";

const RegisterPage = () => {
    return <RegisterForm googleEnabled={googleConfigured()} emailEnabled={emailConfigured()} />;
};

export default RegisterPage;
