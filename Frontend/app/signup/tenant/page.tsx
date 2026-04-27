"use client";

import { useState } from "react";
import {
	Users,
	User,
	Phone,
	Mail,
	FileText,
	CheckCircle,
	ArrowLeft,
	ArrowRight,
	Briefcase,
} from "lucide-react";
import axios from "axios";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

const tenantAgreements = [
	"I agree not to engage in secret brokering or subletting without explicit permission from the property owner.",
	"I commit to complying with all lease terms and conditions set by the property owner.",
	"I will pay rent on time and maintain the property in good condition during my tenancy.",
	"I understand that I must provide accurate personal and employment information for verification.",
	"I agree to report any property issues or maintenance needs through the Akeray platform.",
	"I will respect the property and neighbors, following all building rules and regulations.",
	"I understand that lease violations may result in termination of my tenancy agreement.",
	"I consent to background verification and credit checks as required by property owners.",
];

export default function TenantSignupPage() {
	const [formData, setFormData] = useState({
		firstname: "",
		lastname: "",
		idNumber: "",
		phone: "",
		email: "",
		occupation: "",
		password: "",
		confirmPassword: "",
		agreementsAccepted: false,
	});
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");
	const router = useRouter();
	const { toast } = useToast();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		if (
			!formData.firstname ||
			!formData.lastname ||
			!formData.idNumber ||
			!formData.phone ||
			!formData.occupation ||
			!formData.password
		) {
			setError("Please fill in all required fields");
			setIsLoading(false);
			return;
		}

		if (formData.password !== formData.confirmPassword) {
			setError("Passwords do not match");
			setIsLoading(false);
			return;
		}

		if (!formData.phone.startsWith("+251")) {
			setError("Phone number must start with +251");
			setIsLoading(false);
			return;
		}

		if (!formData.agreementsAccepted) {
			setError("Please accept all agreements to continue");
			setIsLoading(false);
			return;
		}

		try {
			const response = await axios.post(
				"http://localhost:5000/auth/tenant/signup",
				{
					firstname: formData.firstname,
					lastname: formData.lastname,
					idNumber: formData.idNumber,
					phone: formData.phone,
					email: formData.email,
					occupation: formData.occupation,
					password: formData.password,
				}
			);

			if (response.status === 200 || response.status === 201) {
				toast({
					title: "Registration Successful!, OTP sent to email",
					description: "Your application has been submitted for review.",
				});
				router.push("/signup/approval-wait");
			} else {
				setError("Something went wrong. Please try again.");
			}
		} catch (err: any) {
			console.error(err);
			setError(err?.response?.data?.message || "Registration failed");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="min-h-screen bg-neutral-50 py-4 px-2 sm:px-4">
			<div className="container mx-auto max-w-3xl">
				<div className="text-center mb-6">
					<div className="mx-auto w-16 h-16 bg-primary-500 rounded-xl flex items-center justify-center shadow-md mb-3 relative hover:shadow-lg transition-shadow">
						<Users className="h-8 w-8 text-white" />
						<div className="absolute -top-1 -right-1 w-6 h-6 bg-emerald-400 rounded-full flex items-center justify-center">
							<span className="text-xs font-bold text-gray-800">T</span>
						</div>
					</div>
					<h1 className="text-xl sm:text-2xl font-bold text-primary-500 mb-1">
						Join as a Tenant
					</h1>
					<p className="text-sm sm:text-base text-gray-600 mb-1">
						Find your perfect home with Akeray
					</p>
					<p className="text-xs sm:text-sm text-gray-500">
						Create your account to start browsing verified properties
					</p>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
					<div className="lg:col-span-2">
						<Card className="shadow-md border-border bg-white hover:shadow-lg transition-shadow">
							<CardHeader>
								<CardTitle className="text-lg sm:text-xl font-semibold text-gray-900">
									Tenant Registration Form
								</CardTitle>
								<CardDescription className="text-gray-600 text-sm">
									Please provide accurate information for account verification
								</CardDescription>
							</CardHeader>
							<CardContent>
								{error && (
									<Alert variant="destructive" className="mb-4">
										<AlertDescription className="text-sm">
											{error}
										</AlertDescription>
									</Alert>
								)}

								<form onSubmit={handleSubmit} className="space-y-4">
									<div className="space-y-3">
										<h3 className="text-base sm:text-lg font-semibold text-gray-900 border-b pb-1">
											Personal Information
										</h3>

										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div className="space-y-2">
												<Label
													htmlFor="firstname"
													className="text-xs sm:text-sm font-semibold text-gray-700"
												>
													Full Name *
												</Label>
												<div className="relative">
													<User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
													<Input
														id="firstname"
														name="firstname"
														type="text"
														placeholder="Enter your first name"
														className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
														value={formData.firstname}
														onChange={(e) =>
															setFormData({
																...formData,
																firstname: e.target.value,
															})
														}
														required
													/>
												</div>
											</div>

											<div className="space-y-2">
												<Label
													htmlFor="lastname"
													className="text-xs sm:text-sm font-semibold text-gray-700"
												>
													Father's Name *
												</Label>
												<div className="relative">
													<User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
													<Input
														id="lastname"
														name="lastname"
														type="text"
														placeholder="Enter your last name"
														className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
														value={formData.lastname}
														onChange={(e) =>
															setFormData({
																...formData,
																lastname: e.target.value,
															})
														}
														required
													/>
												</div>
											</div>
										</div>

										<div className="space-y-2">
											<Label
												htmlFor="idNumber"
												className="text-xs sm:text-sm font-semibold text-gray-700"
											>
												ID Number *
											</Label>
											<div className="relative">
												<FileText className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
												<Input
													id="idNumber"
													placeholder="Enter your ID number"
													className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
													value={formData.idNumber}
													onChange={(e) =>
														setFormData({
															...formData,
															idNumber: e.target.value,
														})
													}
													required
												/>
											</div>
										</div>

										<div className="space-y-2">
											<Label
												htmlFor="occupation"
												className="text-xs sm:text-sm font-semibold text-gray-700"
											>
												Occupation *
											</Label>
											<div className="relative">
												<Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
												<Input
													id="occupation"
													placeholder="e.g., Software Engineer, Teacher, Business Owner"
													className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
													value={formData.occupation}
													onChange={(e) =>
														setFormData({
															...formData,
															occupation: e.target.value,
														})
													}
													required
												/>
											</div>
										</div>
									</div>

									<div className="space-y-3">
										<h3 className="text-base sm:text-lg font-semibold text-gray-900 border-b pb-1">
											Contact Information
										</h3>

										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div className="space-y-2">
												<Label
													htmlFor="phone"
													className="text-xs sm:text-sm font-semibold text-gray-700"
												>
													Phone Number *
												</Label>
												<div className="relative">
													<Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
													<Input
														id="phone"
														placeholder="+251911234567"
														className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
														value={formData.phone}
														onChange={(e) =>
															setFormData({
																...formData,
																phone: e.target.value,
															})
														}
														required
													/>
												</div>
											</div>

											<div className="space-y-2">
												<Label
													htmlFor="email"
													className="text-xs sm:text-sm font-semibold text-gray-700"
												>
													Email Address (Optional)
												</Label>
												<div className="relative">
													<Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
													<Input
														id="email"
														type="email"
														placeholder="your.email@example.com"
														className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
														value={formData.email}
														onChange={(e) =>
															setFormData({
																...formData,
																email: e.target.value,
															})
														}
													/>
												</div>
											</div>
										</div>
									</div>

									<div className="space-y-3">
										<h3 className="text-base sm:text-lg font-semibold text-gray-900 border-b pb-1">
											Account Security
										</h3>

										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div className="space-y-2">
												<Label
													htmlFor="password"
													className="text-xs sm:text-sm font-semibold text-gray-700"
												>
													Password *
												</Label>
												<Input
													id="password"
													type="password"
													placeholder="Create a strong password"
													className="h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
													value={formData.password}
													onChange={(e) =>
														setFormData({
															...formData,
															password: e.target.value,
														})
													}
													required
												/>
											</div>

											<div className="space-y-2">
												<Label
													htmlFor="confirmPassword"
													className="text-xs sm:text-sm font-semibold text-gray-700"
												>
													Confirm Password *
												</Label>
												<Input
													id="confirmPassword"
													type="password"
													placeholder="Confirm your password"
													className="h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
													value={formData.confirmPassword}
													onChange={(e) =>
														setFormData({
															...formData,
															confirmPassword: e.target.value,
														})
													}
													required
												/>
											</div>
										</div>
									</div>

									<Button
										type="submit"
										className="w-full h-10 bg-primary-500 hover:bg-primary-600 text-white font-medium rounded-lg transition-colors disabled:opacity-50"
										disabled={isLoading || !formData.agreementsAccepted}
									>
										{isLoading ? (
											<div className="flex items-center space-x-2">
												<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
												<span className="text-sm">
													Submitting Application...
												</span>
											</div>
										) : (
											<div className="flex items-center space-x-2">
												<span className="text-sm">Submit Application</span>
												<ArrowRight className="h-4 w-4" />
											</div>
										)}
									</Button>
								</form>
							</CardContent>
						</Card>
					</div>

					<div className="lg:col-span-1">
						<Card className="shadow-md border-border bg-white hover:shadow-lg transition-shadow sticky top-4">
							<CardHeader>
								<CardTitle className="text-base sm:text-lg font-semibold text-gray-900">
									Tenant Agreements
								</CardTitle>
								<CardDescription className="text-gray-600 text-sm">
									Please read and accept all terms
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-3">
								<div className="max-h-72 overflow-y-auto space-y-2 pr-1">
									{tenantAgreements.map((agreement, index) => (
										<div
											key={index}
											className="p-2 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
										>
											<div className="flex items-start space-x-2">
												<div className="w-5 h-5 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0 mt-0.5">
													<span className="text-xs font-bold text-primary-500">
														{index + 1}
													</span>
												</div>
												<p className="text-sm text-gray-700 leading-relaxed">
													{agreement}
												</p>
											</div>
										</div>
									))}
								</div>

								<div className="border-t pt-2">
									<div className="flex items-start space-x-2">
										<Checkbox
											id="agreements"
											checked={formData.agreementsAccepted}
											onCheckedChange={(checked) =>
												setFormData({
													...formData,
													agreementsAccepted: checked as boolean,
												})
											}
											className="data-[state=checked]:bg-primary-500 data-[state=checked]:border-primary-500 mt-0.5"
										/>
										<Label
											htmlFor="agreements"
											className="text-sm text-gray-700 cursor-pointer leading-relaxed"
										>
											I have read and agree to all the terms and conditions
											listed above. I understand that providing false
											information may result in account suspension.
										</Label>
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				<div className="text-center mt-4">
					<Button
						variant="outline"
						asChild
						className="border-primary-500 hover:bg-neutral-50 text-sm"
					>
						<Link href="/signup" className="flex items-center">
							<ArrowLeft className="mr-1 h-3 w-3" />
							Back to Role Selection
						</Link>
					</Button>
				</div>
			</div>
		</div>
	);
}
