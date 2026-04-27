"use client";

import { useEffect, useState } from "react";
import {
	Save,
	Phone,
	Mail,
	MapPin,
	CreditCard,
	AlertCircle,
	Building,
	FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DashboardLayout from "@/components/dashboard-layout";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

export interface BusinessSetup {
	businessName: string;
	tinNumber: string;
	businessLicense: string;
	businessAddress: string;
	businessCity: string;
	businessPhone: string;
	businessEmail: string;
	bankName: string;
	bankAccount: string;
	vatRegistered: boolean;
	vatNumber: string;
	invoiceTerms: string;
	lateFeeDays: string;
	lateFeeAmount: string;
	invoiceFooter: string;
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function BusinessSetupPage() {
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState("");
	const [formData, setFormData] = useState<BusinessSetup>({
		businessName: "",
		tinNumber: "",
		businessLicense: "",
		businessAddress: "",
		businessCity: "",
		businessPhone: "",
		businessEmail: "",
		bankName: "",
		bankAccount: "",
		vatRegistered: true,
		vatNumber: "",
		invoiceTerms: "",
		lateFeeDays: "",
		lateFeeAmount: "",
		invoiceFooter: "",
	});

	const router = useRouter();
	const { toast } = useToast();

	useEffect(() => {
		const fetchSetup = async () => {
			try {
				setIsLoading(true);
				const res = await api.get<BusinessSetup>("/owner/business-setup");
				if (res.data) {
					setFormData((prev) => ({ ...prev, ...res.data }));
				}
			} catch (err: any) {
				console.error(err);
				setError("Failed to load business setup");
			} finally {
				setIsLoading(false);
			}
		};
		fetchSetup();
	}, []);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		try {
			if (
				!formData.businessName ||
				!formData.tinNumber ||
				!formData.businessAddress ||
				!formData.bankAccount
			) {
				setError("Please fill in all required fields");
				setIsLoading(false);
				return;
			}

			if (formData.tinNumber.length !== 10) {
				setError("TIN number must be exactly 10 digits");
				setIsLoading(false);
				return;
			}

			await api.post("/owner/business-setup", formData);

			toast({
				title: "Business Details Saved Successfully!",
				description:
					"Your business information has been saved and will be used for all invoices.",
			});
			router.push("/dashboard/owner/invoices");
		} catch (err: any) {
			console.error(err);
			setError(err.message || "Failed to save business setup");
		} finally {
			setIsLoading(false);
		}
	};

	const handleInputChange = (
		field: keyof BusinessSetup,
		value: string | boolean
	) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
	};

	if (isLoading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading business setup...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<AlertCircle className="h-12 w-12 text-gray-600" />
					<p className="mt-4 text-sm text-red-600">{error}</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<h1 className="text-lg font-semibold text-gray-900">
						Business Setup
					</h1>
					<p className="text-sm text-gray-600">
						Configure your business details for invoice generation
					</p>
					<p className="text-xs text-gray-500">
						This information will be used on all invoices sent to tenants
					</p>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
						{/* Business Information */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base">
									<Building className="h-5 w-5 text-emerald-600" />
									<span>Business Information</span>
								</CardTitle>
								<CardDescription>
									Your business details for official invoices
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								{error && (
									<Alert variant="destructive">
										<AlertDescription>{error}</AlertDescription>
									</Alert>
								)}

								<div className="space-y-2">
									<Label
										htmlFor="businessName"
										className="text-sm font-medium text-gray-700"
									>
										Business Name *
									</Label>
									<Input
										id="businessName"
										placeholder="e.g., Akeray Properties"
										className="h-10 border-gray-200 focus:border-emerald-500"
										value={formData.businessName}
										onChange={(e) =>
											handleInputChange("businessName", e.target.value)
										}
										required
									/>
								</div>

								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label
											htmlFor="tinNumber"
											className="text-sm font-medium text-gray-700"
										>
											TIN Number *
										</Label>
										<div className="relative">
											<FileText className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
											<Input
												id="tinNumber"
												placeholder="0012345678"
												maxLength={10}
												className="pl-8 h-10 border-gray-200 focus:border-emerald-500"
												value={formData.tinNumber}
												onChange={(e) =>
													handleInputChange("tinNumber", e.target.value)
												}
												required
											/>
										</div>
										<p className="text-xs text-gray-500">
											10-digit Tax Identification Number
										</p>
									</div>

									<div className="space-y-2">
										<Label
											htmlFor="businessLicense"
											className="text-sm font-medium text-gray-700"
										>
											Business License
										</Label>
										<Input
											id="businessLicense"
											placeholder="BL-123456789"
											className="h-10 border-gray-200 focus:border-emerald-500"
											value={formData.businessLicense}
											onChange={(e) =>
												handleInputChange("businessLicense", e.target.value)
											}
										/>
									</div>
								</div>

								<div className="space-y-2">
									<Label
										htmlFor="businessAddress"
										className="text-sm font-medium text-gray-700"
									>
										Business Address *
									</Label>
									<div className="relative">
										<MapPin className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
										<Input
											id="businessAddress"
											placeholder="Street address, building name"
											className="pl-8 h-10 border-gray-200 focus:border-emerald-500"
											value={formData.businessAddress}
											onChange={(e) =>
												handleInputChange("businessAddress", e.target.value)
											}
											required
										/>
									</div>
								</div>

								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label
											htmlFor="businessPhone"
											className="text-sm font-medium text-gray-700"
										>
											Business Phone *
										</Label>
										<div className="relative">
											<Phone className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
											<Input
												id="businessPhone"
												placeholder="+251911123456"
												className="pl-8 h-10 border-gray-200 focus:border-emerald-500"
												value={formData.businessPhone}
												onChange={(e) =>
													handleInputChange("businessPhone", e.target.value)
												}
												required
											/>
										</div>
									</div>

									<div className="space-y-2">
										<Label
											htmlFor="businessEmail"
											className="text-sm font-medium text-gray-700"
										>
											Business Email *
										</Label>
										<div className="relative">
											<Mail className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
											<Input
												id="businessEmail"
												type="email"
												placeholder="business@example.com"
												className="pl-8 h-10 border-gray-200 focus:border-emerald-500"
												value={formData.businessEmail}
												onChange={(e) =>
													handleInputChange("businessEmail", e.target.value)
												}
												required
											/>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* Banking & Tax Information */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base">
									<CreditCard className="h-5 w-5 text-blue-600" />
									<span>Banking & Tax Information</span>
								</CardTitle>
								<CardDescription>
									Financial details for payment processing
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label
											htmlFor="bankName"
											className="text-sm font-medium text-gray-700"
										>
											Bank Name *
										</Label>
										<Input
											id="bankName"
											placeholder="Commercial Bank of Ethiopia"
											className="h-10 border-gray-200 focus:border-emerald-500"
											value={formData.bankName}
											onChange={(e) =>
												handleInputChange("bankName", e.target.value)
											}
											required
										/>
									</div>

									<div className="space-y-2">
										<Label
											htmlFor="bankAccount"
											className="text-sm font-medium text-gray-700"
										>
											Bank Account Number *
										</Label>
										<Input
											id="bankAccount"
											placeholder="1000123456789"
											className="h-10 border-gray-200 focus:border-emerald-500"
											value={formData.bankAccount}
											onChange={(e) =>
												handleInputChange("bankAccount", e.target.value)
											}
											required
										/>
									</div>
								</div>

								<div className="p-2 rounded-lg bg-blue-50 border border-blue-100">
									<div className="flex items-center space-x-2 mb-2">
										<AlertCircle className="h-4 w-4 text-blue-600" />
										<h4 className="text-sm font-semibold text-blue-800">
											VAT Registration
										</h4>
									</div>
									<div className="space-y-2">
										<div className="flex items-center justify-between">
											<span className="text-sm font-medium text-blue-700">
												VAT Registered Business
											</span>
											<Badge className="bg-emerald-100 text-emerald-800 text-sm">
												{formData.vatRegistered ? "Yes" : "No"}
											</Badge>
										</div>
										{formData.vatRegistered && (
											<div className="space-y-2">
												<Label
													htmlFor="vatNumber"
													className="text-sm font-medium text-blue-700"
												>
													VAT Registration Number
												</Label>
												<Input
													id="vatNumber"
													placeholder="VAT-123456789"
													className="h-10 border-blue-200 focus:border-blue-500"
													value={formData.vatNumber}
													onChange={(e) =>
														handleInputChange("vatNumber", e.target.value)
													}
												/>
											</div>
										)}
									</div>
								</div>
							</CardContent>
						</Card>

						{/* Invoice Settings */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base">
									<FileText className="h-5 w-5 text-purple-600" />
									<span>Invoice Settings</span>
								</CardTitle>
								<CardDescription>
									Configure invoice terms and conditions
								</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								<div className="space-y-2">
									<Label
										htmlFor="invoiceTerms"
										className="text-sm font-medium text-gray-700"
									>
										Invoice Terms & Conditions
									</Label>
									<Textarea
										id="invoiceTerms"
										placeholder="Payment terms, conditions, and policies..."
										className="min-h-20 border-gray-200 focus:border-emerald-500"
										value={formData.invoiceTerms}
										onChange={(e) =>
											handleInputChange("invoiceTerms", e.target.value)
										}
										rows={4}
									/>
								</div>

								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label
											htmlFor="lateFeeDays"
											className="text-sm font-medium text-gray-700"
										>
											Late Fee Grace Period (Days)
										</Label>
										<Input
											id="lateFeeDays"
											type="number"
											placeholder="5"
											className="h-10 border-gray-200 focus:border-emerald-500"
											value={formData.lateFeeDays}
											onChange={(e) =>
												handleInputChange("lateFeeDays", e.target.value)
											}
										/>
									</div>

									<div className="space-y-2">
										<Label
											htmlFor="lateFeeAmount"
											className="text-sm font-medium text-gray-700"
										>
											Late Fee Amount (ETB)
										</Label>
										<Input
											id="lateFeeAmount"
											type="number"
											placeholder="500"
											className="h-10 border-gray-200 focus:border-emerald-500"
											value={formData.lateFeeAmount}
											onChange={(e) =>
												handleInputChange("lateFeeAmount", e.target.value)
											}
										/>
									</div>
								</div>

								<div className="space-y-2">
									<Label
										htmlFor="invoiceFooter"
										className="text-sm font-medium text-gray-700"
									>
										Invoice Footer Message
									</Label>
									<Textarea
										id="invoiceFooter"
										placeholder="Footer message for invoices..."
										className="min-h-16 border-gray-200 focus:border-emerald-500"
										value={formData.invoiceFooter}
										onChange={(e) =>
											handleInputChange("invoiceFooter", e.target.value)
										}
										rows={3}
									/>
								</div>
							</CardContent>
						</Card>

						{/* Preview */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base">
									<FileText className="h-5 w-5 text-orange-600" />
									<span>Invoice Preview</span>
								</CardTitle>
								<CardDescription>
									How your business information will appear on invoices
								</CardDescription>
							</CardHeader>
							<CardContent className="p-3">
								<div className="p-4 border border-dashed border-gray-300 rounded-lg bg-gray-50">
									<div className="text-center mb-4">
										<h3 className="text-base font-semibold text-gray-900">
											INVOICE
										</h3>
										<p className="text-sm text-gray-600">Official Invoice</p>
									</div>

									<div className="space-y-4">
										<div>
											<h4 className="text-sm font-semibold text-gray-900 mb-2">
												From:
											</h4>
											<div className="text-sm space-y-1">
												<p className="font-semibold">
													{formData.businessName || "Your Business Name"}
												</p>
												<p>TIN: {formData.tinNumber || "Your TIN Number"}</p>
												<p>
													{formData.businessAddress || "Your Business Address"}
												</p>
												<p>{formData.businessPhone}</p>
												<p>{formData.businessEmail}</p>
											</div>
										</div>

										<div className="border-t pt-3">
											<h4 className="text-sm font-semibold text-gray-900 mb-2">
												Sample Invoice Item:
											</h4>
											<div className="bg-white p-2 rounded border">
												<div className="flex justify-between text-sm">
													<span>Monthly Rent</span>
													<span>{formatCurrency(18000)}</span>
												</div>
												<div className="flex justify-between text-sm">
													<span>VAT (15%)</span>
													<span>{formatCurrency(2700)}</span>
												</div>
												<div className="flex justify-between font-semibold border-t pt-2 mt-2 text-sm">
													<span>Total</span>
													<span className="text-emerald-600">
														{formatCurrency(20700)}
													</span>
												</div>
											</div>
										</div>

										<div className="border-t pt-3">
											<h4 className="text-sm font-semibold text-gray-900 mb-2">
												Terms:
											</h4>
											<p className="text-xs text-gray-600">
												{formData.invoiceTerms ||
													"Your invoice terms will appear here"}
											</p>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>
					</div>

					{/* Submit Button */}
					<div className="flex justify-end space-x-2 mt-4">
						<Button
							type="button"
							variant="outline"
							onClick={() => router.back()}
							className="border-gray-300 hover:bg-gray-50 text-sm"
						>
							Cancel
						</Button>
						<Button
							type="submit"
							variant="outline"
							className="border-emerald-300 hover:bg-emerald-50 text-sm"
							disabled={isLoading}
						>
							{isLoading ? (
								<div className="flex items-center space-x-2">
									<div className="w-4 h-4 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
									<span>Saving...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<Save className="h-4 w-4" />
									<span>Save Business Details</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
