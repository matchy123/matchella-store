import RegisterForm from "@/components/forms/RegisterForm";
import { googleConfigured } from "@/server/google";

export const dynamic = "force-dynamic";

const RegisterPage = () => {
    return <RegisterForm googleEnabled={googleConfigured()} />;
};

export default RegisterPage;
