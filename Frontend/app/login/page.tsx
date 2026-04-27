"use client";
import axios from "axios";
import type React from "react";
import { useState } from "react";
import { Eye, EyeOff, Mail, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, Building2, Home } from "lucide-react";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";

type LoginResponse = {
	message: string;
	accessToken: string;
	refreshToken: string;
	role: string;
};

type Profile = {
	id: number;
	email: string;
	firstname?: string;
	lastname?: string;
};

export default function LoginPage() {
	const [formData, setFormData] = useState({
		email: "",
		password: "",
		rememberMe: false,
	});

	const [showPassword, setShowPassword] = useState(false);
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");
	const router = useRouter();
	const { toast } = useToast();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		if (!formData.email || !formData.password) {
			setError("Please fill in all fields.");
			setIsLoading(false);
			return;
		}

		const roles = ["admin", "owner", "tenant"];
		const baseURL = "http://localhost:5000/auth";

		for (const role of roles) {
			try {
				const response = await axios.post<LoginResponse>(
					`${baseURL}/${role}/login`,
					{
						email: formData.email,
						password: formData.password,
					}
				);

				const { accessToken, refreshToken, role: returnedRole } = response.data;

				localStorage.setItem("accessToken", accessToken);
				localStorage.setItem("refreshToken", refreshToken);
				localStorage.setItem("userRole", returnedRole);
				axios.defaults.headers.common[
					"Authorization"
				] = `Bearer ${accessToken}`;

				// Fetch profile
				const profileResponse = await axios.get<
					Profile & { role: string; status?: string; rejectionReason?: string }
				>(`${baseURL}/me`);
				const profileData = profileResponse.data;

				if (!profileData.id || !profileData.role) {
					throw new Error("Profile data incomplete");
				}

				// If rejected, redirect to correction flow instead of dashboard
				if (
					profileData.status &&
					profileData.status.toString().toLowerCase() === "rejected"
				) {
					const rolePath = profileData.role.toLowerCase();
					toast({
						title: "Action needed",
						description:
							"Your application was rejected. Please correct the required fields to resubmit.",
					});
					router.push(
						`/signup/${rolePath}/correction?email=${encodeURIComponent(
							formData.email
						)}`
					);
					return;
				}

				toast({
					title: "Login successful",
					description: `Welcome back, ${
						profileData.firstname ?? profileData.email
					}!`,
				});

				router.push(`/dashboard/${profileData.role}`);
				return;
			} catch (err: any) {
				const serverMessage = err.response?.data?.message;
				const errorCode = err.response?.data?.code;

				console.warn(`Login failed for role: ${role}`, serverMessage || err);

				if (serverMessage === "Account pending admin approval") {
					setError(
						"Your account is pending admin approval. Please wait for confirmation."
					);
					setIsLoading(false);
					return;
				}
			}
		}

		setError("Invalid email or password.");
		setIsLoading(false);
	};

	return (
		<div className="min-h-screen bg-background flex items-center justify-center p-2 sm:p-4 relative overflow-hidden">
			{/* Back to home button */}
			<div className="absolute top-4 left-4 z-20">
				<Link
					href="/"
					className="flex items-center gap-1 px-3 py-2 rounded-lg bg-card/90 text-foreground hover:bg-muted shadow-md transition-all border border-border"
				>
					<Home className="h-4 w-4" />
					<span className="text-xs sm:text-sm font-medium">Back to Home</span>
				</Link>
			</div>

			<div className="w-full max-w-sm space-y-6 relative z-10">
				{/* Logo and Branding */}
				<div className="text-center">
					<div className="mx-auto w-16 h-16 bg-primaryBlue-500 rounded-xl flex items-center justify-center shadow-md mb-3 relative">
						<Building2 className="h-8 w-8 text-white" />
						<div className="absolute -top-1 -right-1 w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center border-2 border-background">
							<span className="text-xs font-bold text-gray-800">A</span>
						</div>
					</div>
					<h1 className="text-xl sm:text-2xl font-bold text-primaryBlue-600 mb-1">
						Akeray PMS
					</h1>
					<p className="text-sm text-foreground/80 font-medium">
						Property Management System
					</p>
					<p className="text-xs text-muted-foreground">
						Efficient Property Management for Ethiopia
					</p>
				</div>

				{/* Login Card */}
				<Card className="shadow-2xl border-border bg-card">
					<CardHeader className="text-center pb-4 space-y-1">
						<CardTitle className="text-lg sm:text-xl font-bold text-foreground">
							Welcome Back
						</CardTitle>
						<CardDescription className="text-muted-foreground text-sm">
							Sign in to access your dashboard
						</CardDescription>
					</CardHeader>
					<CardContent className="space-y-4">
						{error && (
							<Alert variant="destructive" className="border-red-200 bg-red-50">
								<AlertDescription className="text-red-800 text-sm">
									{error}
								</AlertDescription>
							</Alert>
						)}

						<form onSubmit={handleSubmit} className="space-y-4">
							<div className="space-y-2">
								<Label
									htmlFor="email"
									className="text-xs sm:text-sm font-semibold text-foreground/90"
								>
									Email Address
								</Label>
								<div className="relative">
									<Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
									<Input
										id="email"
										type="email"
										placeholder="your@email.com"
										className="pl-10 h-11 rounded-xl border-border bg-background/50 focus:bg-background transition-all focus:ring-primaryBlue-500/20 text-sm"
										value={formData.email}
										onChange={(e) =>
											setFormData({ ...formData, email: e.target.value })
										}
										required
									/>
								</div>
							</div>

							<div className="space-y-2">
								<Label
									htmlFor="password"
									className="text-xs sm:text-sm font-semibold text-foreground/90"
								>
									Password
								</Label>
								<div className="relative">
									<Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
									<Input
										id="password"
										type={showPassword ? "text" : "password"}
										placeholder="••••••••"
										className="pl-10 pr-10 h-11 rounded-xl border-border bg-background/50 focus:bg-background transition-all focus:ring-primaryBlue-500/20 text-sm"
										value={formData.password}
										onChange={(e) =>
											setFormData({ ...formData, password: e.target.value })
										}
										required
									/>
									<button
										type="button"
										onClick={() => setShowPassword(!showPassword)}
										className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
									>
										{showPassword ? (
											<EyeOff className="h-4 w-4" />
										) : (
											<Eye className="h-4 w-4" />
										)}
									</button>
								</div>
							</div>

							<div className="flex items-center justify-between">
								<div className="flex items-center space-x-2">
									<Checkbox
										id="remember"
										checked={formData.rememberMe}
										onCheckedChange={(checked) =>
											setFormData({
												...formData,
												rememberMe: checked as boolean,
											})
										}
										className="data-[state=checked]:bg-primaryBlue-500 data-[state=checked]:border-primaryBlue-500"
									/>
									<Label
										htmlFor="remember"
										className="text-xs sm:text-sm text-muted-foreground cursor-pointer"
									>
										Remember me
									</Label>
								</div>
								<Link
									href="/forgot-password"
									className="text-xs sm:text-sm text-primaryBlue-500 hover:text-primaryBlue-600 font-medium"
								>
									Forgot password?
								</Link>
							</div>

							<Button
								type="submit"
								className="w-full h-10 bg-primaryBlue-500 hover:bg-primaryBlue-600 text-white font-medium rounded-lg transition-all duration-300"
								disabled={isLoading}
							>
								{isLoading ? (
									<div className="flex items-center space-x-2">
										<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
										<span className="text-sm">Signing in...</span>
									</div>
								) : (
									<div className="flex items-center space-x-2">
										<span className="text-sm">Sign In</span>
										<ArrowRight className="h-4 w-4" />
									</div>
								)}
							</Button>
						</form>

						<div className="text-center text-xs sm:text-sm text-muted-foreground border-t border-border pt-4">
							Need help? Contact support at{" "}
							<a
								href="mailto:support@akeray.et"
								className="text-primaryBlue-500 hover:underline font-bold"
							>
								support@akeray.et
							</a>
						</div>
					</CardContent>
				</Card>
			</div>
		</div>
	);
}
