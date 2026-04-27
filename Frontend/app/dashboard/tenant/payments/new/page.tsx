"use client";

import { useState, useEffect, FormEvent } from "react";
import {
	CreditCard,
	DollarSign,
	Calendar,
	Building,
	ArrowLeft,
	Save,
	User,
	Upload,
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
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

const paymentMethods = [
	{
		value: "bank_transfer",
		label: "Bank Transfer",
		description: "Transfer to landlord's bank account",
		processingTime: "Instant verification",
	},
	{
		value: "mobile_money",
		label: "Mobile Money",
		description: "CBE Birr, M-Birr, HelloCash",
		processingTime: "Instant verification",
	},
	{
		value: "cash",
		label: "Cash Payment",
		description: "Pay directly to property manager",
		processingTime: "Manual verification required",
	},
];

interface Owner {
	id: number;
	firstname: string;
	lastname: string;
	bankName: string;
	bankAccount: string;
	phone: string;
	email: string;
}

interface Lease {
	id: string;
	rentAmount: string;
	unit: { id: number; unitNumber: string; monthlyRent: number };
	property: { id: number; name: string; monthlyRent: number; ownerId?: number };
}

interface BusinessSetup {
	businessName: string;
	businessPhone: string;
	businessEmail: string;
	bankName: string;
	bankAccount: string;
}

interface Payment {
	id: string;
	amount: number;
	dueDate: string;
	status: "paid" | "due" | "overdue" | "unpaid" | "rejected" | "pending";
	paymentMethod: string | null;
	referenceNumber: string;
	notes: string;
	lease?: Lease;
}

function formatCurrency(value: number | undefined): string {
	return value !== undefined ? `${value.toLocaleString()} ETB` : "N/A";
}

export default function TenantMakePaymentPage() {
	const { toast } = useToast();
	const router = useRouter();
	const searchParams = useSearchParams();
	const paymentId = searchParams.get("id");
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [errors, setErrors] = useState<{
		paymentMethod?: string;
		referenceNumber?: string;
		amount?: string;
		uploadedDocuments?: string;
	}>({});
	const [paymentData, setPaymentData] = useState<Payment | null>(null);
	const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [ownerData, setOwnerData] = useState<Owner | null>(null);
	const [businessSetup, setBusinessSetup] = useState<BusinessSetup | null>(
		null
	);
	const [formData, setFormData] = useState({
		paymentMethod: "",
		referenceNumber: "",
		notes: "",
		amount: 0,
		paymentType: "rent" as "rent" | "sale",
		uploadedDocuments: [] as File[],
	});

	const selectedMethod = paymentMethods.find(
		(m) => m.value === formData.paymentMethod
	);

	useEffect(() => {
		async function fetchData() {
			const token = localStorage.getItem("accessToken");
			if (!token) {
				setError("You must be logged in to view this data.");
				setIsLoading(false);
				return;
			}

			try {
				const [paymentRes, leaseRes, businessRes] = await Promise.all([
					paymentId
						? api.get<Payment>(`/tenant/payments/${paymentId}`, {
								headers: { Authorization: `Bearer ${token}` },
						  })
						: Promise.resolve(null),
					api.get<Lease[]>("/tenant/leases", {
						headers: { Authorization: `Bearer ${token}` },
					}),
					api.get<BusinessSetup>("/tenant/business-setup", {
						headers: { Authorization: `Bearer ${token}` },
					}),
				]);

				if (paymentRes) setPaymentData(paymentRes.data);
				const lease = leaseRes.data?.[0];
				setLeaseData(lease);
				setBusinessSetup(businessRes.data);

				if (lease?.property?.ownerId) {
					const ownerRes = await api.get<Owner>(
						`/owners/${lease.property.ownerId}`,
						{
							headers: { Authorization: `Bearer ${token}` },
						}
					);
					setOwnerData(ownerRes.data);
				}

				setFormData((prev) => ({
					...prev,
					amount:
						Number(paymentRes?.data?.lease?.rentAmount) ||
						lease?.unit?.monthlyRent ||
						lease?.property?.monthlyRent ||
						0,
				}));
				setError("");
			} catch (err: any) {
				setError(
					err?.response?.data?.message || "Failed to fetch payment details."
				);
			} finally {
				setIsLoading(false);
			}
		}

		fetchData();
	}, [paymentId]);

	const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = e.target.files ? Array.from(e.target.files) : [];
		if (
			files.some(
				(file) =>
					!["application/pdf", "image/jpeg", "image/png"].includes(file.type)
			)
		) {
			toast({
				title: "Invalid file type",
				description: "Only PDF, JPG, or PNG files are allowed",
				variant: "destructive",
			});
			return;
		}
		if (files.some((file) => file.size > 5 * 1024 * 1024)) {
			toast({
				title: "File too large",
				description: "Maximum file size is 5MB",
				variant: "destructive",
			});
			return;
		}
		setFormData((prev) => ({
			...prev,
			uploadedDocuments: [...prev.uploadedDocuments, ...files],
		}));
		setErrors((prev) => ({ ...prev, uploadedDocuments: "" }));
	};

	const removeFile = (index: number) => {
		setFormData((prev) => {
			const newFiles = [...prev.uploadedDocuments];
			newFiles.splice(index, 1);
			return { ...prev, uploadedDocuments: newFiles };
		});
	};

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");
		setErrors({});

		const newErrors: typeof errors = {};
		if (!formData.paymentMethod)
			newErrors.paymentMethod = "Payment method is required.";
		if (!formData.referenceNumber)
			newErrors.referenceNumber = "Reference number is required.";
		if (!formData.amount) newErrors.amount = "Payment amount is required.";
		if (formData.uploadedDocuments.length === 0)
			newErrors.uploadedDocuments = "At least one document is required.";

		if (Object.keys(newErrors).length > 0) {
			setErrors(newErrors);
			setIsLoading(false);
			return;
		}

		if (!paymentId || !paymentData?.lease?.property?.id) {
			setError("Missing payment or property ID.");
			setIsLoading(false);
			return;
		}

		try {
			const token = localStorage.getItem("accessToken");
			const formPayload = new FormData();
			formPayload.append("propertyId", String(paymentData.lease.property.id));
			formPayload.append("amount", formData.amount.toString());
			formPayload.append("paymentMethod", formData.paymentMethod);
			formPayload.append("status", "paid");
			formPayload.append("referenceNumber", formData.referenceNumber);
			formPayload.append("notes", formData.notes || "");
			formPayload.append("date", new Date().toISOString());
			formData.uploadedDocuments.forEach((file) =>
				formPayload.append("uploadedDocuments", file, file.name)
			);

			await api.patch(`/payments/${paymentId}`, formPayload, {
				headers: {
					Authorization: `Bearer ${token}`,
					"Content-Type": "multipart/form-data",
				},
			});

			toast({
				title: "Payment Updated!",
				description: `Payment of ${formatCurrency(
					formData.amount
				)} was updated successfully.`,
			});
			router.push("/dashboard/tenant/payments");
		} catch (err: any) {
			const message = Array.isArray(err?.response?.data?.message)
				? err.response.data.message.join(", ")
				: err?.response?.data?.message ||
				  "Could not update payment. Try again.";
			setError(message);
		} finally {
			setIsLoading(false);
		}
	};

	if (isLoading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<CreditCard className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading payment details...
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
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Make Payment
							</h1>
							<p className="text-sm text-gray-600">
								Submit your rental payment securely
							</p>
							<p className="text-xs text-gray-500">
								Payment ID: {paymentData?.id || "N/A"}
							</p>
						</div>
						<Button
							variant="outline"
							asChild
							className="border-gray-300 hover:bg-gray-50 text-sm"
						>
							<Link href="/dashboard/tenant/payments">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Payments
							</Link>
						</Button>
					</div>
				</div>

				{error && (
					<Alert variant="destructive" className="mb-4">
						<AlertDescription className="text-xs">{error}</AlertDescription>
					</Alert>
				)}

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
						{/* Main Form */}
						<div className="xl:col-span-2 space-y-4">
							{/* Payment Information */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<DollarSign className="h-5 w-5 text-emerald-600" />
										<span>Payment Information</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Enter your payment details
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200">
										<div className="flex items-center space-x-2 mb-2">
											<Building className="h-4 w-4 text-emerald-600" />
											<h4 className="text-xs font-medium text-gray-900">
												Rental Information
											</h4>
										</div>
										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
											<div>
												<p className="text-gray-600 font-medium">Property</p>
												<p className="text-gray-900 truncate max-w-[150px]">
													{paymentData?.lease?.property?.name || "N/A"}
												</p>
											</div>
											<div>
												<p className="text-gray-600 font-medium">Unit</p>
												<p className="text-gray-900 truncate max-w-[150px]">
													{paymentData?.lease?.unit?.unitNumber || "N/A"}
												</p>
											</div>
											<div>
												<p className="text-gray-600 font-medium">
													Monthly Rent
												</p>
												<p className="text-gray-900 truncate max-w-[150px]">
													{formatCurrency(
														Number(paymentData?.lease?.rentAmount) ||
															paymentData?.lease?.unit?.monthlyRent ||
															paymentData?.lease?.property?.monthlyRent
													)}
												</p>
											</div>
											<div>
												<p className="text-gray-600 font-medium">Due Date</p>
												<div className="space-y-1">
													<p className="text-gray-900">
														{paymentData?.dueDate
															? new Date(
																	paymentData.dueDate
															  ).toLocaleDateString()
															: "—"}
													</p>
													{paymentData?.dueDate &&
														paymentData?.status !== "paid" &&
														(() => {
															const daysDiff = Math.ceil(
																(new Date(paymentData.dueDate).getTime() -
																	Date.now()) /
																	(1000 * 60 * 60 * 24)
															);
															if (daysDiff >= 0 && daysDiff <= 10) {
																return (
																	<p className="text-xs text-red-600 font-medium">
																		Due in {daysDiff} day
																		{daysDiff === 1 ? "" : "s"}
																	</p>
																);
															}
															if (daysDiff < 0) {
																return (
																	<p className="text-xs text-red-600 font-medium">
																		Overdue by {Math.abs(daysDiff)} day
																		{Math.abs(daysDiff) === 1 ? "" : "s"}
																	</p>
																);
															}
															return null;
														})()}
												</div>
											</div>
										</div>
									</div>
									<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
										<div className="space-y-1">
											<Label
												htmlFor="amount"
												className="text-xs font-medium text-gray-700"
											>
												Payment Amount (ETB) *
											</Label>
											{errors.amount && (
												<p className="text-xs text-red-600">{errors.amount}</p>
											)}
											<div className="relative">
												<DollarSign className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
												<Input
													id="amount"
													type="text"
													value={formatCurrency(formData.amount)}
													readOnly
													className="pl-10 border-gray-300 focus:border-emerald-500 bg-gray-50 text-xs cursor-not-allowed"
												/>
											</div>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="paymentType"
												className="text-xs font-medium text-gray-700"
											>
												Payment Type
											</Label>
											<Select
												value={formData.paymentType}
												onValueChange={(value) =>
													setFormData({
														...formData,
														paymentType: value as "rent" | "sale",
													})
												}
											>
												<SelectTrigger className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-xs">
													<SelectValue placeholder="Select Payment Type" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="rent" className="text-xs">
														Rent
													</SelectItem>
													<SelectItem value="sale" className="text-xs">
														Sale
													</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</div>
									<div className="space-y-1">
										<Label
											htmlFor="referenceNumber"
											className="text-xs font-medium text-gray-700"
										>
											Reference Number *
										</Label>
										{errors.referenceNumber && (
											<p className="text-xs text-red-600">
												{errors.referenceNumber}
											</p>
										)}
										<Input
											id="referenceNumber"
											placeholder="Transaction reference or receipt number"
											className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-xs"
											value={formData.referenceNumber}
											onChange={(e) => {
												setFormData({
													...formData,
													referenceNumber: e.target.value,
												});
												setErrors((prev) => ({ ...prev, referenceNumber: "" }));
											}}
										/>
									</div>
									<div className="space-y-1">
										<Label
											htmlFor="notes"
											className="text-xs font-medium text-gray-700"
										>
											Payment Notes (Optional)
										</Label>
										<Textarea
											id="notes"
											placeholder="Any additional information about this payment..."
											className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-xs"
											value={formData.notes}
											onChange={(e) =>
												setFormData({ ...formData, notes: e.target.value })
											}
											rows={3}
										/>
									</div>
								</CardContent>
							</Card>

							{/* Payment Method Selection */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<CreditCard className="h-5 w-5 text-blue-600" />
										<span>Payment Method</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Choose how you want to make your payment
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3">
									{errors.paymentMethod && (
										<p className="text-xs text-red-600 mb-2">
											{errors.paymentMethod}
										</p>
									)}
									<RadioGroup
										value={formData.paymentMethod}
										onValueChange={(value) => {
											setFormData({ ...formData, paymentMethod: value });
											setErrors((prev) => ({ ...prev, paymentMethod: "" }));
										}}
									>
										<div className="space-y-2">
											{paymentMethods.map((method) => (
												<div
													key={method.value}
													className="flex items-center space-x-2"
												>
													<RadioGroupItem
														value={method.value}
														id={method.value}
													/>
													<Label
														htmlFor={method.value}
														className="flex-1 cursor-pointer"
													>
														<div className="flex items-center space-x-3 p-2 rounded-lg border border-gray-200 hover:border-emerald-300 transition-shadow duration-200">
															<div className="space-y-1">
																<p className="text-xs font-medium text-gray-900">
																	{method.label}
																</p>
																<p className="text-xs text-gray-600">
																	{method.description}
																</p>
																<p className="text-xs text-emerald-600 font-medium">
																	{method.processingTime}
																</p>
															</div>
														</div>
													</Label>
												</div>
											))}
										</div>
									</RadioGroup>
									{selectedMethod && (
										<div className="mt-4 p-3 rounded-lg bg-blue-50 border border-blue-200">
											<h4 className="text-xs font-medium text-gray-900 mb-2">
												Payment Instructions for {selectedMethod.label}
											</h4>
											{selectedMethod.value === "bank_transfer" && (
												<div className="text-xs text-gray-900 space-y-1">
													<p>
														Business Bank: {businessSetup?.bankName || "N/A"}
													</p>
													<p>
														Account Name: {businessSetup?.businessName || "N/A"}
													</p>
													<p className="truncate max-w-[200px]">
														Account Number:{" "}
														{businessSetup?.bankAccount || "N/A"}
													</p>
													<p>
														Reference:{" "}
														{paymentData?.lease?.property?.name || "N/A"}
													</p>
												</div>
											)}
											{selectedMethod.value === "mobile_money" && (
												<div className="text-xs text-gray-900 space-y-1">
													<p>
														CBE Birr: {businessSetup?.businessPhone || "N/A"}
													</p>
													<p>M-Birr: {businessSetup?.businessPhone || "N/A"}</p>
													<p>
														Reference:{" "}
														{paymentData?.lease?.property?.name || "N/A"}
													</p>
													<p>Send screenshot of transaction as proof</p>
												</div>
											)}
											{selectedMethod.value === "cash" && (
												<div className="text-xs text-gray-900 space-y-1">
													<p>
														Contact property manager to arrange cash payment
													</p>
													<p>Phone: {businessSetup?.businessPhone || "N/A"}</p>
													<p>Ensure you receive a proper receipt</p>
													<p>Payment verification may take 24-48 hours</p>
												</div>
											)}
										</div>
									)}
								</CardContent>
							</Card>

							{/* Document Upload */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<Upload className="h-5 w-5 text-purple-600" />
										<span>Upload Payment Transaction</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Upload a screenshot or document of the transaction as
										confirmation
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									{errors.uploadedDocuments && (
										<p className="text-xs text-red-600">
											{errors.uploadedDocuments}
										</p>
									)}
									<div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-emerald-300 transition-shadow duration-200">
										<Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-700">
												Upload Supporting Documents
											</p>
											<p className="text-xs text-gray-600">
												PDF, JPG, PNG files
											</p>
											<input
												type="file"
												id="documents"
												accept=".pdf,.jpg,.jpeg,.png"
												multiple
												onChange={handleFileUpload}
												className="hidden"
											/>
											<Button
												type="button"
												variant="outline"
												onClick={() =>
													document.getElementById("documents")?.click()
												}
												className="border-gray-300 hover:bg-emerald-50 text-xs"
											>
												<Upload className="h-4 w-4 mr-2" />
												Choose Documents
											</Button>
										</div>
									</div>
									{formData.uploadedDocuments.length > 0 && (
										<div>
											<p className="text-xs font-medium text-gray-700 mb-2">
												Uploaded Documents ({formData.uploadedDocuments.length})
											</p>
											<div className="space-y-2">
												{formData.uploadedDocuments.map((doc, index) => (
													<div
														key={index}
														className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
													>
														<span className="text-xs text-gray-900 truncate max-w-[150px]">
															{doc.name}
														</span>
														<div className="flex items-center space-x-2">
															<Badge className="bg-emerald-100 text-emerald-800 text-xs">
																Uploaded
															</Badge>
															<Button
																variant="ghost"
																size="sm"
																onClick={() => removeFile(index)}
																className="text-red-600 hover:bg-red-50"
															>
																Remove
															</Button>
														</div>
													</div>
												))}
											</div>
										</div>
									)}
								</CardContent>
							</Card>
						</div>

						{/* Sidebar */}
						<div className="xl:col-span-1 space-y-4">
							{/* Payment Summary */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<DollarSign className="h-5 w-5 text-yellow-600" />
										<span>Payment Summary</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Review your payment details
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-2">
									<div className="space-y-2 text-xs">
										<div className="flex justify-between">
											<span className="text-gray-600">Payment Amount</span>
											<span className="font-medium text-gray-900 truncate max-w-[150px]">
												{formatCurrency(formData.amount)}
											</span>
										</div>
										<div className="flex justify-between">
											<span className="text-gray-600">Payment Type</span>
											<Badge className="bg-blue-100 text-blue-800 text-xs">
												{formData.paymentType === "rent"
													? "Monthly Rent"
													: formData.paymentType}
											</Badge>
										</div>
										<div className="flex justify-between">
											<span className="text-gray-600">Due Date</span>
											<span className="font-medium text-gray-900">
												{paymentData?.dueDate
													? new Date(paymentData.dueDate).toLocaleDateString()
													: "—"}
											</span>
										</div>
										<div className="border-t pt-2">
											<div className="flex justify-between">
												<span className="font-medium text-gray-900">
													Total Amount
												</span>
												<span className="font-medium text-gray-900 truncate max-w-[150px]">
													{formatCurrency(formData.amount)}
												</span>
											</div>
										</div>
									</div>
									<div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200 mt-3">
										<h4 className="text-xs font-medium text-gray-900 mb-2">
											Important Notes
										</h4>
										<ul className="text-xs text-gray-900 space-y-1">
											<li>• Payment verification may take 1-2 business days</li>
											<li>• Keep your payment receipt/screenshot</li>
											<li>• Contact landlord if payment is urgent</li>
											<li>• Late payments may incur additional fees</li>
										</ul>
									</div>
								</CardContent>
							</Card>

							{/* Landlord Information */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<User className="h-5 w-5 text-purple-600" />
										<span>Landlord Information</span>
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Contact details for your property owner
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-2">
									{ownerData ? (
										<div className="space-y-2">
											<div className="p-2 rounded-lg bg-purple-50 border border-purple-100">
												<p className="text-xs font-medium text-gray-900 truncate max-w-[200px]">
													{ownerData.firstname} {ownerData.lastname}
												</p>
												<p className="text-xs text-gray-600">Property Owner</p>
												<p className="text-xs text-purple-600 font-medium">
													Akeray Properties
												</p>
											</div>
											<div className="space-y-2">
												<div className="flex items-center space-x-2">
													<div className="p-2 rounded-full bg-emerald-50">
														<User className="h-4 w-4 text-emerald-600" />
													</div>
													<div>
														<p className="text-xs font-medium text-gray-900 truncate max-w-[150px]">
															{ownerData.phone}
														</p>
														<p className="text-xs text-gray-600">Phone</p>
													</div>
												</div>
												<div className="flex items-center space-x-2">
													<div className="p-2 rounded-full bg-blue-50">
														<User className="h-4 w-4 text-blue-600" />
													</div>
													<div>
														<p className="text-xs font-medium text-gray-900 truncate max-w-[150px]">
															{ownerData.email}
														</p>
														<p className="text-xs text-gray-600">Email</p>
													</div>
												</div>
											</div>
										</div>
									) : (
										<p className="text-xs text-gray-600">
											Loading landlord info...
										</p>
									)}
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
							className="border-gray-300 hover:bg-gray-50 text-xs"
						>
							<Link href="/dashboard/tenant/payments">Cancel</Link>
						</Button>
						<Button
							type="submit"
							className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
							disabled={isLoading}
						>
							{isLoading ? (
								<div className="flex items-center space-x-2">
									<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
									<span>Submitting Payment...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<Save className="h-4 w-4" />
									<span>Submit Payment</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
