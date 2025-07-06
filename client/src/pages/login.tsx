import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Target, Eye, EyeOff } from "lucide-react";
import { Link, useLocation } from "wouter";
import logoImage from "@assets/test.png";

const loginSchema = z.object({
  username: z.string().min(1, "Username is required"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function Login() {
  const { login, isLoginPending } = useAuth();
  const { toast } = useToast();
  const [showPassword, setShowPassword] = useState(false);
  const [, setLocation] = useLocation();

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  const onSubmit = async (data: LoginForm) => {
    try {
      await login(data);
      toast({
        title: "Success",
        description: "You have been logged in successfully",
      });
      // Navigate to main app after successful login
      setTimeout(() => {
        setLocation("/");
      }, 100);
    } catch (error: any) {
      toast({
        title: "Login failed",
        description: error.message || "Invalid username or password",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left side - Login Form */}
      <div className="flex-1 flex items-center justify-center bg-white p-8 lg:p-12">
        <div className="w-full max-w-md">
          {/* Logo and Brand */}
          <div className="text-center mb-8">
            <div className="flex items-center justify-center mb-6">
              <div className="w-16 h-16 bg-slate-900 rounded-2xl p-4 shadow-lg">
                <img
                  src={logoImage}
                  alt="Logo"
                  className="w-full h-full object-contain filter brightness-0 invert"
                />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mb-2">
              The Racing Puzzle
            </h1>
            <p className="text-slate-600">
              Professional Racing Analytics Platform
            </p>
          </div>

          {/* Login Card */}
          <Card className="border-0 shadow-xl">
            <CardHeader className="pb-6">
              <CardTitle className="text-2xl font-bold text-slate-900">
                Welcome Back
              </CardTitle>
              <CardDescription className="text-slate-600">
                Sign in to access your racing analytics dashboard
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form
                onSubmit={form.handleSubmit(onSubmit)}
                className="space-y-6"
              >
                <div className="space-y-2">
                  <Label
                    htmlFor="username"
                    className="text-slate-700 font-medium"
                  >
                    Username
                  </Label>
                  <Input
                    id="username"
                    {...form.register("username")}
                    placeholder="Enter your username"
                    className="h-11 border-slate-300 focus:border-slate-500 focus:ring-slate-500"
                  />
                  {form.formState.errors.username && (
                    <p className="text-sm text-red-600">
                      {form.formState.errors.username.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label
                    htmlFor="password"
                    className="text-slate-700 font-medium"
                  >
                    Password
                  </Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      {...form.register("password")}
                      placeholder="Enter your password"
                      className="h-11 border-slate-300 focus:border-slate-500 focus:ring-slate-500 pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-slate-500 hover:text-slate-700"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {form.formState.errors.password && (
                    <p className="text-sm text-red-600">
                      {form.formState.errors.password.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label className="flex items-center space-x-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-slate-300 text-slate-600 focus:ring-slate-500"
                    />
                    <span className="text-slate-600">Remember me</span>
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-slate-600 hover:text-slate-900 hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>

                <Button
                  type="submit"
                  className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white font-medium"
                  disabled={isLoginPending}
                >
                  {isLoginPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    <>
                      <Target className="mr-2 h-4 w-4" />
                      Sign in
                    </>
                  )}
                </Button>
              </form>

              <div className="mt-8 text-center">
                <p className="text-slate-600">
                  Don't have an account?{" "}
                  <Link
                    href="/register"
                    className="text-slate-900 font-medium hover:underline"
                  >
                    Create one here
                  </Link>
                </p>
              </div>

              {/* Demo credentials */}
              <div className="mt-6 p-4 bg-slate-50 rounded-lg border border-slate-200">
                <p className="text-xs text-slate-600 mb-2 font-medium">
                  Demo Credentials:
                </p>
                <div className="text-xs text-slate-500 space-y-1">
                  <p>
                    Username:{" "}
                    <span className="font-mono bg-white px-1 rounded">
                      test
                    </span>
                  </p>
                  <p>
                    Password:{" "}
                    <span className="font-mono bg-white px-1 rounded">
                      test123
                    </span>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Right side - Racing themed visual */}
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 relative overflow-hidden">
        {/* Subtle puzzle pattern background */}
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.3'%3E%3Ccircle cx='30' cy='30' r='4'/%3E%3Ccircle cx='10' cy='10' r='2'/%3E%3Ccircle cx='50' cy='50' r='3'/%3E%3Ccircle cx='10' cy='50' r='2'/%3E%3Ccircle cx='50' cy='10' r='3'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
            backgroundSize: "60px 60px",
          }}
        />

        {/* Content overlay */}
        <div className="relative z-10 flex flex-col justify-center p-12 text-white">
          <div className="max-w-lg">
            <h2 className="text-4xl font-bold mb-6">
              Unlock Racing
              <br />
              <span className="text-slate-400">Analytics</span>
            </h2>
            <p className="text-xl text-slate-300 mb-8 leading-relaxed">
              Access professional-grade racing data, advanced analytics, and
              predictive insights to stay ahead of the competition.
            </p>

            {/* Feature highlights */}
            <div className="space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-slate-400 rounded-full"></div>
                <span className="text-slate-300">
                  Real-time race data and statistics
                </span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-slate-400 rounded-full"></div>
                <span className="text-slate-300">
                  Advanced predictive modeling
                </span>
              </div>
              <div className="flex items-center space-x-3">
                <div className="w-2 h-2 bg-slate-400 rounded-full"></div>
                <span className="text-slate-300">
                  Professional analytics dashboard
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-20 right-20 w-32 h-32 border border-slate-700 rounded-full opacity-20"></div>
        <div className="absolute bottom-20 right-32 w-16 h-16 border border-slate-600 rounded-full opacity-30"></div>
        <div className="absolute top-1/2 right-12 w-8 h-8 bg-slate-700 rounded-full opacity-40"></div>
      </div>
    </div>
  );
}
