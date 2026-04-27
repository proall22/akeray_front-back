"use client";

import { useState } from "react";
import axios from "axios";

import {
	Building2,
	Upload,
	MapPin,
	Phone,
	Mail,
	User,
	FileText,
	CheckCircle,
	ArrowLeft,
	ArrowRight,
} from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

const ownerAgreements = [
	"I agree not to rent my property outside the Akeray system for 3 weeks after listing, unless no suitable tenant is found through the platform.",
	"I understand that I am free to sell my property at any time without restrictions from Akeray.",
	"I commit to providing accurate and up-to-date information about my property, including photos, descriptions, and pricing.",
	"I agree to respond to tenant inquiries within 24 hours during business days.",
	"I will maintain my property in good condition and address maintenance issues promptly.",
	"I understand that Akeray will charge a service fee for successful tenant placements and ongoing management services.",
	"I agree to comply with all local housing laws and regulations in Ethiopia.",
	"I consent to background verification of my ownership documents and identity for platform security.",
];

export default function OwnerSignupPage() {
	const [formData, setFormData] = useState({
		firstname: "",
		lastname: "",
		idNumber: "",
		phone: "",
		email: "",
		password: "",
		confirmPassword: "",
		location: "",
		googleMapLink: "",
		ownershipProof: null as File | null,
		agreementsAccepted: false,
	});
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");
	const router = useRouter();
	const { toast } = useToast();

	const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (file) {
			console.log("File selected:", file);
			setFormData({ ...formData, ownershipProof: file });
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		if (
			!formData.firstname ||
			!formData.lastname ||
			!formData.idNumber ||
			!formData.phone ||
			!formData.password ||
			!formData.email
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

		if (!formData.ownershipProof) {
			setError("Please upload ownership proof document");
			setIsLoading(false);
			return;
		}

		if (!formData.agreementsAccepted) {
			setError("Please accept all agreements to continue");
			setIsLoading(false);
			return;
		}

		try {
			const data = new FormData();
			data.append("firstname", formData.firstname);
			data.append("lastname", formData.lastname);
			data.append("idNumber", formData.idNumber);
			data.append("phone", formData.phone);
			data.append("email", formData.email);
			data.append("password", formData.password);
			data.append("location", formData.location);
			data.append("googleMapLink", formData.googleMapLink);
			data.append("agreementsAccepted", formData.agreementsAccepted.toString());
			data.append("ownershipProof", formData.ownershipProof);

			for (const [key, value] of data.entries()) {
				console.log(`${key}:`, value);
			}

			const response = await axios.post(
				"http://localhost:5000/auth/owner/signup",
				data,
				{
					headers: {
						"Content-Type": "multipart/form-data",
					},
				}
			);

			toast({
				title: "Registration Successful!",
				description:
					"Your application has been submitted for review. You will receive SMS and email confirmation shortly.",
			});
			router.push("/signup/approval-wait");
		} catch (err: any) {
			setError(err.response?.data?.message || "Registration failed.");
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<div className="min-h-screen bg-neutral-50 py-4 px-2 sm:px-4">
			<div className="container mx-auto max-w-3xl">
				<div className="text-center mb-6">
					<div className="mx-auto w-16 h-16 bg-primary-500 rounded-xl flex items-center justify-center shadow-md mb-3 relative hover:shadow-lg transition-shadow">
						<Building2 className="h-8 w-8 text-white" />
						<div className="absolute -top-1 -right-1 w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
							<span className="text-xs font-bold text-gray-800">A</span>
						</div>
					</div>
					<h1 className="text-xl sm:text-2xl font-bold text-primary-500 mb-1">
						Become a Property Owner
					</h1>
					<p className="text-sm sm:text-base text-gray-600 mb-1">
						Join Ethiopia's leading property management platform
					</p>
					<p className="text-xs sm:text-sm text-gray-500">
						Start earning from your properties today
					</p>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
					<div className="lg:col-span-2">
						<Card className="shadow-md border-border bg-white hover:shadow-lg transition-shadow">
							<CardHeader>
								<CardTitle className="text-lg sm:text-xl font-semibold text-gray-900">
									Owner Registration Form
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
														placeholder="Enter your full name"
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
														placeholder="Enter father's name"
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
											Location Information
										</h3>

										<div className="space-y-2">
											<Label
												htmlFor="location"
												className="text-xs sm:text-sm font-semibold text-gray-700"
											>
												Property Area/Location *
											</Label>
											<div className="relative">
												<MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
												<Input
													id="location"
													placeholder="e.g., Bole, Kazanchis, Piassa"
													className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
													value={formData.location}
													onChange={(e) =>
														setFormData({
															...formData,
															location: e.target.value,
														})
													}
													required
												/>
											</div>
										</div>

										<div className="space-y-2">
											<Label
												htmlFor="googleMapLink"
												className="text-xs sm:text-sm font-semibold text-gray-700"
											>
												Google Maps Link (Optional)
											</Label>
											<div className="relative">
												<MapPin className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
												<Input
													id="googleMapLink"
													placeholder="https://maps.google.com/..."
													className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-primary-500 focus:ring-1 focus:ring-primary-500/20 text-sm"
													value={formData.googleMapLink}
													onChange={(e) =>
														setFormData({
															...formData,
															googleMapLink: e.target.value,
														})
													}
												/>
											</div>
											<p className="text-xs text-gray-500">
												Provide a Google Maps link to your property location for
												better visibility
											</p>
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

									<div className="space-y-3">
										<h3 className="text-base sm:text-lg font-semibold text-gray-900 border-b pb-1">
											Ownership Verification
										</h3>

										<div className="space-y-2">
											<Label
												htmlFor="ownershipProof"
												className="text-xs sm:text-sm font-semibold text-gray-700"
											>
												Ownership Proof Document *
											</Label>
											<div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-primary-500 transition-colors">
												<Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
												<div className="space-y-1">
													<p className="text-sm font-medium text-gray-700">
														Upload property ownership documents
													</p>
													<p className="text-xs text-gray-500">
														Accepted formats: PDF, JPG, PNG (Max 10MB)
													</p>
													<input
														type="file"
														id="ownershipProof"
														accept=".pdf,.jpg,.jpeg,.png"
														onChange={handleFileUpload}
														className="hidden"
														required
													/>
													<Button
														type="button"
														variant="outline"
														onClick={() =>
															document.getElementById("ownershipProof")?.click()
														}
														className="border-primary-500 hover:bg-neutral-50 text-sm"
													>
														Choose File
													</Button>
													{formData.ownershipProof && (
														<p className="text-sm text-primary-500 font-medium">
															✓ {formData.ownershipProof.name}
														</p>
													)}
												</div>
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
									Owner Agreements
								</CardTitle>
								<CardDescription className="text-gray-600 text-sm">
									Please read and accept all terms
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-3">
								<div className="max-h-72 overflow-y-auto space-y-2 pr-1">
									{ownerAgreements.map((agreement, index) => (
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
