"use client";

import { useState, useEffect } from "react";
import {
	Building,
	ArrowLeft,
	Save,
	User,
	Phone,
	Mail,
	Calendar,
	DollarSign,
	FileText,
	CreditCard,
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
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import api from "@/lib/api";

interface Property {
	id: number;
	name: string;
	address: string;
	salePrice?: number;
	squareMeters?: number;
	yearBuilt: number;
	type: string;
	pricePerUnit: number;
}

interface Tenant {
	firstname: string;
	lastname: string;
	phone?: string;
	email: string;
	occupation?: string;
	emergencyContactName?: string;
	emergencyContactPhone?: string;
	emergencyContactRelation?: string;
}

function formatCurrency(value: number | undefined): string {
	return value !== undefined ? `${value.toLocaleString()} ETB` : "N/A";
}

export default function BuyRequestPage() {
	const params = useParams() as { id?: string; unitId?: string };
	const router = useRouter();
	const [isLoading, setIsLoading] = useState(false);
	const [loadingData, setLoadingData] = useState(true);
	const [error, setError] = useState("");
	const [errors, setErrors] = useState<{
		fullName?: string;
		phone?: string;
		email?: string;
		occupation?: string;
		monthlyIncome?: string;
		downPayment?: string;
		emergencyContactName?: string;
		emergencyContactPhone?: string;
		agreeToTerms?: string;
		agreeToInspection?: string;
	}>({});
	const [preferredDate, setPreferredDate] = useState<Date>();
	const [property, setProperty] = useState<Property | null>(null);
	const [formData, setFormData] = useState({
		fullName: "",
		phone: "",
		email: "",
		occupation: "",
		monthlyIncome: "",
		downPayment: "",
		financingType: "cash",
		bankName: "",
		loanAmount: "",
		intendedUse: "personal",
		moveInDate: "",
		emergencyContactName: "",
		emergencyContactPhone: "",
		emergencyContactRelation: "",
		additionalRequests: "",
		agreeToTerms: false,
		agreeToInspection: false,
		purchaseType: "online",
	});

	useEffect(() => {
		async function fetchData() {
			if (!params.id) {
				setError("Invalid property ID.");
				setLoadingData(false);
				return;
			}

			const token =
				localStorage.getItem("token") || localStorage.getItem("accessToken");
			if (!token) {
				setError("You must be logged in to view this data.");
				setLoadingData(false);
				return;
			}

			const config = {
				headers: { Authorization: `Bearer ${token}` },
			};

			try {
				const [propertyRes, tenantRes] = await Promise.all([
					api.get<Property>(`/tenant/properties/${params.id}`, config),
					api.get<Tenant>(`/tenant/me`, config),
				]);

				setProperty(propertyRes.data);
				setFormData((prev) => ({
					...prev,
					fullName:
						`${tenantRes.data.firstname} ${tenantRes.data.lastname}`.trim(),
					phone: tenantRes.data.phone || "",
					email: tenantRes.data.email,
					occupation: tenantRes.data.occupation || "",
					emergencyContactName: tenantRes.data.emergencyContactName || "",
					emergencyContactPhone: tenantRes.data.emergencyContactPhone || "",
					emergencyContactRelation:
						tenantRes.data.emergencyContactRelation || "",
				}));
				setError("");
			} catch (err: any) {
				setError(
					err.response?.data?.message ||
						"Failed to load property or tenant data."
				);
			} finally {
				setLoadingData(false);
			}
		}

		fetchData();
	}, [params.id]);

	const handleChange = (
		e:
			| React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
			| { name: string; value: string | boolean }
	) => {
		const { name, value } = "target" in e ? e.target : e;
		setFormData((prev) => ({ ...prev, [name]: value }));
		setErrors((prev) => ({ ...prev, [name]: "" }));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");
		setErrors({});

		const newErrors: typeof errors = {};
		if (!formData.fullName.trim())
			newErrors.fullName = "Please enter your full name.";
		if (!formData.phone.trim())
			newErrors.phone = "Please enter your phone number.";
		if (!formData.email.trim())
			newErrors.email = "Please enter your email address.";
		if (!formData.occupation.trim())
			newErrors.occupation = "Please enter your occupation.";
		if (!formData.monthlyIncome.trim())
			newErrors.monthlyIncome = "Please enter your monthly income.";
		if (!formData.downPayment.trim())
			newErrors.downPayment = "Please enter your down payment amount.";
		if (!formData.emergencyContactName.trim())
			newErrors.emergencyContactName =
				"Please enter the emergency contact name.";
		if (!formData.emergencyContactPhone.trim())
			newErrors.emergencyContactPhone =
				"Please enter the emergency contact phone number.";
		if (!formData.agreeToTerms)
			newErrors.agreeToTerms = "Please agree to the terms and conditions.";
		if (!formData.agreeToInspection)
			newErrors.agreeToInspection = "Please consent to property inspection.";

		if (Object.keys(newErrors).length > 0) {
			setErrors(newErrors);
			setIsLoading(false);
			return;
		}

		const token =
			localStorage.getItem("token") || localStorage.getItem("accessToken");
		if (!token) {
			setError("You must be logged in.");
			setIsLoading(false);
			return;
		}

		try {
			const payload: any = {
				propertyId: params.id,
				salePrice: property?.salePrice ?? 0,
				...formData,
				moveInDate: preferredDate ? format(preferredDate, "yyyy-MM-dd") : "",
			};

			if (params.unitId) {
				payload.unitId = params.unitId;
			}

			await api.post("/user/sales", payload, {
				headers: { Authorization: `Bearer ${token}` },
			});

			if (formData.purchaseType === "online") {
				router.push(
					params.unitId
						? `/dashboard/tenant/properties/${params.id}/units/${params.unitId}/sale-agreement`
						: `/dashboard/tenant/properties/${params.id}/sale-agreement`
				);
			} else {
				router.push(`/dashboard/tenant/purchase-requests`);
			}
		} catch (err: any) {
			setError(err.response?.data?.message || "Failed to submit request.");
		} finally {
			setIsLoading(false);
		}
	};

	if (loadingData) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading purchase details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<div className="flex items-center space-x-2 mb-2">
						<Button
							variant="outline"
							asChild
							className="border-gray-300 hover:bg-gray-50 text-sm"
						>
							<Link
								href={
									params.unitId
										? `/dashboard/tenant/properties/${params.id}/units/${params.unitId}`
										: `/dashboard/tenant/properties/${params.id}`
								}
							>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to {params.unitId ? "Unit Details" : "Property Details"}
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							Purchase Application
						</h1>
						<p className="text-sm text-gray-600">
							Apply to purchase {property?.name || "Property"}
						</p>
						<p className="text-xs text-gray-500">
							Complete the application form to submit your purchase request
						</p>
					</div>
				</div>

				<form onSubmit={handleSubmit}>
					{error && (
						<Alert variant="destructive" className="mb-4">
							<AlertDescription className="text-xs">{error}</AlertDescription>
						</Alert>
					)}

					<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
						{/* Main Form */}
						<div className="xl:col-span-2 space-y-4">
							{/* Personal Information */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Personal Information
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Your basic information for the purchase application
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
										<div className="space-y-1">
											<Label
												htmlFor="fullName"
												className="text-xs font-medium text-gray-700"
											>
												Full Name *
											</Label>
											{errors.fullName && (
												<p className="text-xs text-red-600">
													{errors.fullName}
												</p>
											)}
											<Input
												id="fullName"
												name="fullName"
												value={formData.fullName}
												onChange={handleChange}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												required
											/>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="occupation"
												className="text-xs font-medium text-gray-700"
											>
												Occupation *
											</Label>
											{errors.occupation && (
												<p className="text-xs text-red-600">
													{errors.occupation}
												</p>
											)}
											<Input
												id="occupation"
												name="occupation"
												value={formData.occupation}
												onChange={handleChange}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												required
											/>
										</div>
									</div>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
										<div className="space-y-1">
											<Label
												htmlFor="phone"
												className="text-xs font-medium text-gray-700"
											>
												Phone Number *
											</Label>
											{errors.phone && (
												<p className="text-xs text-red-600">{errors.phone}</p>
											)}
											<Input
												id="phone"
												name="phone"
												value={formData.phone}
												onChange={handleChange}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												required
											/>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="email"
												className="text-xs font-medium text-gray-700"
											>
												Email Address *
											</Label>
											{errors.email && (
												<p className="text-xs text-red-600">{errors.email}</p>
											)}
											<Input
												id="email"
												name="email"
												type="email"
												value={formData.email}
												onChange={handleChange}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												required
											/>
										</div>
									</div>
									<div className="space-y-1">
										<Label
											htmlFor="monthlyIncome"
											className="text-xs font-medium text-gray-700"
										>
											Monthly Income (ETB) *
										</Label>
										{errors.monthlyIncome && (
											<p className="text-xs text-red-600">
												{errors.monthlyIncome}
											</p>
										)}
										<div className="relative">
											<DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
											<Input
												id="monthlyIncome"
												name="monthlyIncome"
												type="number"
												placeholder="50000"
												className="pl-10 border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												value={formData.monthlyIncome}
												onChange={handleChange}
												required
											/>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Financial Information */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Financial Information
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Your financial details for the purchase
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="space-y-1">
										<Label
											htmlFor="downPayment"
											className="text-xs font-medium text-gray-700"
										>
											Down Payment (ETB) *
										</Label>
										{errors.downPayment && (
											<p className="text-xs text-red-600">
												{errors.downPayment}
											</p>
										)}
										<div className="relative">
											<DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
											<Input
												id="downPayment"
												name="downPayment"
												type="number"
												placeholder="1000000"
												className="pl-10 border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												value={formData.downPayment}
												onChange={handleChange}
												required
											/>
										</div>
									</div>
									<div className="space-y-2">
										<Label className="text-xs font-medium text-gray-700">
											Financing Type *
										</Label>
										<RadioGroup
											value={formData.financingType}
											onValueChange={(value) =>
												handleChange({ name: "financingType", value })
											}
										>
											<div className="space-y-2">
												<div className="flex items-center space-x-2">
													<RadioGroupItem value="cash" id="cash" />
													<Label
														htmlFor="cash"
														className="flex-1 cursor-pointer"
													>
														<div className="flex items-center space-x-3 p-2 rounded-lg border border-gray-200 hover:bg-emerald-50">
															<DollarSign className="h-5 w-5 text-emerald-600" />
															<div>
																<p className="text-xs font-medium text-gray-700">
																	Cash Payment
																</p>
																<p className="text-xs text-gray-600">
																	Full payment in cash
																</p>
															</div>
														</div>
													</Label>
												</div>
												<div className="flex items-center space-x-2">
													<RadioGroupItem value="bank_loan" id="bank_loan" />
													<Label
														htmlFor="bank_loan"
														className="flex-1 cursor-pointer"
													>
														<div className="flex items-center space-x-3 p-2 rounded-lg border border-gray-200 hover:bg-blue-50">
															<CreditCard className="h-5 w-5 text-blue-600" />
															<div>
																<p className="text-xs font-medium text-gray-700">
																	Bank Loan
																</p>
																<p className="text-xs text-gray-600">
																	Finance through bank mortgage
																</p>
															</div>
														</div>
													</Label>
												</div>
												<div className="flex items-center space-x-2">
													<RadioGroupItem
														value="installment"
														id="installment"
													/>
													<Label
														htmlFor="installment"
														className="flex-1 cursor-pointer"
													>
														<div className="flex items-center space-x-3 p-2 rounded-lg border border-gray-200 hover:bg-purple-50">
															<Calendar className="h-5 w-5 text-purple-600" />
															<div>
																<p className="text-xs font-medium text-gray-700">
																	Installment Plan
																</p>
																<p className="text-xs text-gray-600">
																	Pay in monthly installments
																</p>
															</div>
														</div>
													</Label>
												</div>
											</div>
										</RadioGroup>
									</div>
									{formData.financingType === "bank_loan" && (
										<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
											<div className="space-y-1">
												<Label
													htmlFor="bankName"
													className="text-xs font-medium text-gray-700"
												>
													Bank Name
												</Label>
												<Input
													id="bankName"
													name="bankName"
													value={formData.bankName}
													onChange={handleChange}
													className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
													placeholder="e.g., Commercial Bank of Ethiopia"
												/>
											</div>
											<div className="space-y-1">
												<Label
													htmlFor="loanAmount"
													className="text-xs font-medium text-gray-700"
												>
													Loan Amount (ETB)
												</Label>
												<Input
													id="loanAmount"
													name="loanAmount"
													type="number"
													value={formData.loanAmount}
													onChange={handleChange}
													className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
													placeholder="2500000"
												/>
											</div>
										</div>
									)}
									<div className="space-y-1">
										<Label
											htmlFor="intendedUse"
											className="text-xs font-medium text-gray-700"
										>
											Intended Use
										</Label>
										<Select
											value={formData.intendedUse}
											onValueChange={(value) =>
												handleChange({ name: "intendedUse", value })
											}
										>
											<SelectTrigger className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="personal">
													Personal Residence
												</SelectItem>
												<SelectItem value="investment">
													Investment Property
												</SelectItem>
												<SelectItem value="business">Business Use</SelectItem>
											</SelectContent>
										</Select>
									</div>
									<div className="space-y-1">
										<Label className="text-xs font-medium text-gray-700">
											Preferred Closing Date
										</Label>
										<Popover>
											<PopoverTrigger asChild>
												<Button
													variant="outline"
													className="w-full justify-start border-gray-300 hover:bg-gray-50 text-sm"
												>
													<Calendar className="h-4 w-4 mr-2 text-gray-400" />
													{preferredDate
														? format(preferredDate, "PPP")
														: "Select preferred date"}
												</Button>
											</PopoverTrigger>
											<PopoverContent className="w-auto p-0">
												<CalendarComponent
													mode="single"
													selected={preferredDate}
													onSelect={setPreferredDate}
													initialFocus
												/>
											</PopoverContent>
										</Popover>
									</div>
								</CardContent>
							</Card>

							{/* Emergency Contact & References */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Emergency Contact & References
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Contact information for verification
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="space-y-2">
										<h4 className="text-xs font-medium text-gray-700">
											Emergency Contact
										</h4>
										<div className="grid grid-cols-1 md:grid-cols-3 gap-3">
											<div className="space-y-1">
												<Label
													htmlFor="emergencyContactName"
													className="text-xs font-medium text-gray-700"
												>
													Full Name *
												</Label>
												{errors.emergencyContactName && (
													<p className="text-xs text-red-600">
														{errors.emergencyContactName}
													</p>
												)}
												<Input
													id="emergencyContactName"
													name="emergencyContactName"
													value={formData.emergencyContactName}
													onChange={handleChange}
													className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
													required
												/>
											</div>
											<div className="space-y-1">
												<Label
													htmlFor="emergencyContactPhone"
													className="text-xs font-medium text-gray-700"
												>
													Phone Number *
												</Label>
												{errors.emergencyContactPhone && (
													<p className="text-xs text-red-600">
														{errors.emergencyContactPhone}
													</p>
												)}
												<Input
													id="emergencyContactPhone"
													name="emergencyContactPhone"
													value={formData.emergencyContactPhone}
													onChange={handleChange}
													className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
													required
												/>
											</div>
											<div className="space-y-1">
												<Label
													htmlFor="emergencyContactRelation"
													className="text-xs font-medium text-gray-700"
												>
													Relationship
												</Label>
												<Select
													value={formData.emergencyContactRelation}
													onValueChange={(value) =>
														handleChange({
															name: "emergencyContactRelation",
															value,
														})
													}
												>
													<SelectTrigger className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm">
														<SelectValue placeholder="Select relationship" />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="parent">Parent</SelectItem>
														<SelectItem value="sibling">Sibling</SelectItem>
														<SelectItem value="spouse">Spouse</SelectItem>
														<SelectItem value="friend">Friend</SelectItem>
														<SelectItem value="other">Other</SelectItem>
													</SelectContent>
												</Select>
											</div>
										</div>
									</div>
									<div className="space-y-1">
										<Label
											htmlFor="additionalRequests"
											className="text-xs font-medium text-gray-700"
										>
											Additional Requests or Comments
										</Label>
										<Textarea
											id="additionalRequests"
											name="additionalRequests"
											placeholder="Any special requests, questions, or additional information..."
											className="min-h-20 border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
											value={formData.additionalRequests}
											onChange={handleChange}
										/>
									</div>
								</CardContent>
							</Card>

							{/* Purchase Type Selection */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Purchase Processing Method
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Choose how you'd like to complete the purchase agreement
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3">
									<RadioGroup
										value={formData.purchaseType}
										onValueChange={(value) =>
											handleChange({ name: "purchaseType", value })
										}
									>
										<div className="space-y-2">
											<div className="flex items-center space-x-2">
												<RadioGroupItem value="online" id="online" />
												<Label
													htmlFor="online"
													className="flex-1 cursor-pointer"
												>
													<div className="flex items-center space-x-3 p-2 rounded-lg border border-gray-200 hover:bg-emerald-50">
														<CreditCard className="h-5 w-5 text-emerald-600" />
														<div>
															<p className="text-xs font-medium text-gray-700">
																Online Purchase Agreement
															</p>
															<p className="text-xs text-gray-600">
																Complete everything digitally with online
																payment
															</p>
															<p className="text-xs text-emerald-600">
																✓ Faster processing • ✓ Instant confirmation
															</p>
														</div>
													</div>
												</Label>
											</div>
											<div className="flex items-center space-x-2">
												<RadioGroupItem value="in-person" id="in-person" />
												<Label
													htmlFor="in-person"
													className="flex-1 cursor-pointer"
												>
													<div className="flex items-center space-x-3 p-2 rounded-lg border border-gray-200 hover:bg-blue-50">
														<User className="h-5 w-5 text-blue-600" />
														<div>
															<p className="text-xs font-medium text-gray-700">
																In-Person Meeting
															</p>
															<p className="text-xs text-gray-600">
																Schedule a meeting with the property owner
															</p>
															<p className="text-xs text-blue-600">
																✓ Personal consultation • ✓ Property inspection
																included
															</p>
														</div>
													</div>
												</Label>
											</div>
										</div>
									</RadioGroup>
								</CardContent>
							</Card>

							{/* Terms and Conditions */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Terms and Conditions
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Please read and agree to the following
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="flex items-start space-x-2">
										<Checkbox
											id="agreeToTerms"
											name="agreeToTerms"
											checked={formData.agreeToTerms}
											onCheckedChange={(checked) =>
												handleChange({
													name: "agreeToTerms",
													value: checked as boolean,
												})
											}
											className="mt-1"
										/>
										<Label
											htmlFor="agreeToTerms"
											className="text-xs text-gray-700 cursor-pointer leading-relaxed"
										>
											I agree to the purchase terms and conditions, including
											the sale price of {formatCurrency(property?.salePrice)}. I
											understand that providing false information may result in
											application rejection.
										</Label>
									</div>
									{errors.agreeToTerms && (
										<p className="text-xs text-red-600">
											{errors.agreeToTerms}
										</p>
									)}
									<div className="flex items-start space-x-2">
										<Checkbox
											id="agreeToInspection"
											name="agreeToInspection"
											checked={formData.agreeToInspection}
											onCheckedChange={(checked) =>
												handleChange({
													name: "agreeToInspection",
													value: checked as boolean,
												})
											}
											className="mt-1"
										/>
										<Label
											htmlFor="agreeToInspection"
											className="text-xs text-gray-700 cursor-pointer leading-relaxed"
										>
											I consent to property inspection, title verification, and
											legal documentation review as required by the property
											owner for purchase approval.
										</Label>
									</div>
									{errors.agreeToInspection && (
										<p className="text-xs text-red-600">
											{errors.agreeToInspection}
										</p>
									)}
								</CardContent>
							</Card>
						</div>

						{/* Sidebar */}
						<div className="xl:col-span-1 space-y-4">
							{/* Purchase Summary */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Purchase Summary
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Review your purchase application
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-2">
									<div className="bg-blue-50 p-2 rounded-lg border border-blue-100">
										<h4 className="text-xs font-medium text-blue-800 mb-1">
											Property Details
										</h4>
										<div className="space-y-1 text-xs">
											<div className="flex justify-between">
												<span className="text-blue-700">Property Name:</span>
												<span className="text-blue-600 font-medium truncate max-w-[150px]">
													{property?.name || "N/A"}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-blue-700">Property Type:</span>
												<span className="text-blue-600 font-medium truncate max-w-[150px]">
													{property?.type || "N/A"}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-blue-700">Year Built:</span>
												<span className="text-blue-600 font-medium">
													{property?.yearBuilt || "N/A"} G.C
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-blue-700">Property Size:</span>
												<span className="text-blue-600 font-medium">
													{property?.squareMeters
														? `${property.squareMeters} (sq ft / m²)`
														: "N/A"}
												</span>
											</div>
										</div>
									</div>
									<div className="bg-emerald-50 p-2 rounded-lg border border-emerald-100">
										<h4 className="text-xs font-medium text-emerald-800 mb-1">
											Financial Summary
										</h4>
										<div className="space-y-1 text-xs">
											<div className="flex justify-between">
												<span className="text-emerald-700">Sale Price:</span>
												<span className="text-emerald-600 font-medium truncate max-w-[150px]">
													{formatCurrency(property?.salePrice)}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-emerald-700">
													Price per Katha / Sq. ft:
												</span>
												<span className="text-emerald-600 font-medium truncate max-w-[150px]">
													{formatCurrency(property?.pricePerUnit)}
												</span>
											</div>
											{formData.downPayment && (
												<div className="flex justify-between">
													<span className="text-emerald-700">
														Down Payment:
													</span>
													<span className="text-emerald-600 font-medium truncate max-w-[150px]">
														{parseFloat(formData.downPayment)
															? formatCurrency(parseFloat(formData.downPayment))
															: "N/A"}
													</span>
												</div>
											)}
										</div>
									</div>
									<div className="bg-yellow-50 p-2 rounded-lg border border-yellow-100">
										<h4 className="text-xs font-medium text-yellow-800 mb-1">
											Next Steps
										</h4>
										<div className="text-xs text-yellow-700 space-y-1">
											{formData.purchaseType === "online" ? (
												<>
													<p>• Application review (1-2 hours)</p>
													<p>• Digital purchase agreement</p>
													<p>• Online payment processing</p>
													<p>• Title transfer documentation</p>
												</>
											) : (
												<>
													<p>• Application review (1-2 hours)</p>
													<p>• Schedule in-person meeting</p>
													<p>• Property inspection and agreement signing</p>
													<p>• Payment and title transfer</p>
												</>
											)}
										</div>
									</div>
								</CardContent>
							</Card>
						</div>
					</div>

					{/* Submit Button */}
					<div className="flex justify-end space-x-2 mt-4">
						<Button
							type="button"
							variant="outline"
							asChild
							className="border-gray-300 hover:bg-gray-50 text-sm"
						>
							<Link
								href={
									params.unitId
										? `/dashboard/tenant/properties/${params.id}/units/${params.unitId}`
										: `/dashboard/tenant/properties/${params.id}`
								}
							>
								Cancel
							</Link>
						</Button>
						<Button
							type="submit"
							className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
							disabled={isLoading}
						>
							{isLoading ? (
								<div className="flex items-center space-x-2">
									<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
									<span>Submitting Application...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<Save className="h-4 w-4" />
									<span>Submit Purchase Application</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
