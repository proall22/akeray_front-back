"use client";

import { useState, useEffect } from "react";
import {
	CreditCard,
	ArrowLeft,
	CheckCircle,
	Building,
	DollarSign,
	Calendar,
	Upload,
	Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

interface PaymentMethod {
	value: "bank_transfer" | "certified_check" | "cash_deposit";
	label: string;
	icon: string;
	description: string;
	processingTime: string;
}

interface Sale {
	id: string;
	propertyId: number;
	unitId: number;
	fullName: string;
	phone: string;
	email: string;
	salePrice: number;
	status: string;
	property: {
		id: number;
		name: string;
		address: string;
		owner: {
			firstname: string;
			lastname: string;
			bankName: string;
			bankAccount: string;
			phone: string;
		};
	};
	unit: {
		id: number;
		unitNumber: string;
		salePrice: number;
		area: string;
		bedrooms: number;
		bathrooms: number;
		size: number;
	};
	agreement: {
		closingDate: string;
		titleTransferFee: number;
		legalFee: number;
		registrationFee: number;
	};
}

const paymentMethods: PaymentMethod[] = [
	{
		value: "bank_transfer",
		label: "Bank Transfer",
		icon: "🏦",
		description: "Transfer to property owner's bank account",
		processingTime: "1-2 business days verification",
	},
	{
		value: "certified_check",
		label: "Certified Check",
		icon: "📋",
		description: "Bank-certified check payment",
		processingTime: "Same day verification",
	},
	{
		value: "cash_deposit",
		label: "Cash Deposit",
		icon: "💵",
		description: "Cash deposit at designated bank",
		processingTime: "Instant verification with receipt",
	},
];

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function PurchasePaymentPage() {
	const params = useParams();
	const router = useRouter();
	const { toast } = useToast();
	const [isLoading, setIsLoading] = useState(false);
	const [loadingData, setLoadingData] = useState(true);
	const [sales, setSales] = useState<Sale[]>([]);
	const [error, setError] = useState("");
	const [selectedMethod, setSelectedMethod] = useState<PaymentMethod | null>(
		null
	);
	const [formData, setFormData] = useState({
		paymentMethod: "",
		referenceNumber: "",
		notes: "",
		receiptImages: [] as File[],
	});

	useEffect(() => {
		const fetchSales = async () => {
			try {
				const response = await api.get<Sale[]>("/user/sales");
				setSales(response.data);
			} catch (err) {
				setError("Failed to fetch sales data.");
				console.error("Error fetching sales:", err);
			} finally {
				setLoadingData(false);
			}
		};

		fetchSales();
	}, []);

	const sale = sales.find(
		(s) => s.unit && s.unit.id?.toString() === params.unitId
	);

	const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(e.target.files || []);
		setFormData({
			...formData,
			receiptImages: [...formData.receiptImages, ...files],
		});
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		if (!sale) {
			setError("Sale not found for this unit");
			setIsLoading(false);
			return;
		}

		if (!formData.paymentMethod) {
			setError("Please select a payment method");
			setIsLoading(false);
			return;
		}

		if (!formData.referenceNumber) {
			setError("Please provide a transaction reference number");
			setIsLoading(false);
			return;
		}

		const totalCost =
			Number(sale.unit.salePrice) +
			Number(sale.agreement.registrationFee) +
			Number(sale.agreement.legalFee) +
			Number(sale.agreement.titleTransferFee);

		try {
			await api.post("/purchase-payments", {
				saleId: sale.id,
				amount: totalCost,
				paymentMethod: formData.paymentMethod,
				referenceNumber: formData.referenceNumber,
				notes: formData.notes,
			});

			toast({
				title: "Purchase Payment Submitted Successfully!",
				description: `Your payment of ${formatCurrency(
					totalCost
				)} has been submitted.`,
			});

			router.push(`/dashboard/tenant/purchase-requests`);
		} catch (err: any) {
			setError(
				err?.response?.data?.message ||
					"Failed to submit purchase payment. Please try again."
			);
		} finally {
			setIsLoading(false);
		}
	};

	const totalCost = sale
		? sale.unit.salePrice +
		  sale.agreement.registrationFee +
		  sale.agreement.legalFee +
		  sale.agreement.titleTransferFee
		: 0;

	if (loadingData) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading payment details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (!sale) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-red-600" />
					<p className="mt-4 text-sm text-red-600">Sale data not found.</p>
					<Button
						variant="outline"
						asChild
						className="mt-4 border-gray-300 hover:bg-gray-50 text-sm"
					>
						<Link
							href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/sale-agreement`}
						>
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Sale Agreement
						</Link>
					</Button>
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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/sale-agreement`}
							>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Sale Agreement
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							Complete Purchase Payment
						</h1>
						<p className="text-sm text-gray-600">
							Pay for Unit {sale.unit.unitNumber} to finalize your purchase
						</p>
						<p className="text-xs text-gray-500">
							Submit payment for purchase price and associated fees
						</p>
					</div>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
						{/* Main Form */}
						<div className="xl:col-span-2 space-y-4">
							{/* Payment Overview */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900 flex items-center space-x-2">
										<Building className="h-5 w-5 text-emerald-600" />
										<span>Payment Overview</span>
									</CardTitle>
								</CardHeader>
								<CardContent className="p-3">
									<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-600">
												Property & Unit
											</p>
											<p className="text-sm font-medium text-gray-900 truncate max-w-[150px]">
												{sale.property.name}
											</p>
											<p className="text-xs text-gray-600">
												Unit {sale.unit.unitNumber}
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-600">
												Sale Price
											</p>
											<p className="text-sm font-medium text-emerald-600 truncate max-w-[150px]">
												{formatCurrency(sale.unit.salePrice)}
											</p>
											<p className="text-xs text-gray-600">
												{formatCurrency(sale.unit.size)} ETB/sqm
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-600">
												Total Amount
											</p>
											<p className="text-sm font-medium text-purple-600 truncate max-w-[150px]">
												{formatCurrency(totalCost)}
											</p>
											<p className="text-xs text-gray-600">Including fees</p>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Payment Method Selection */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Payment Method
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Choose how you want to make your payment
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									{error && (
										<Alert variant="destructive">
											<AlertDescription className="text-xs">
												{error}
											</AlertDescription>
										</Alert>
									)}
									<RadioGroup
										value={formData.paymentMethod}
										onValueChange={(value) => {
											setFormData({ ...formData, paymentMethod: value });
											setSelectedMethod(
												paymentMethods.find((m) => m.value === value) || null
											);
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
														<div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 hover:bg-emerald-100">
															<div className="flex items-center space-x-2">
																<span className="text-lg">{method.icon}</span>
																<div>
																	<p className="text-xs font-medium text-gray-700">
																		{method.label}
																	</p>
																	<p className="text-xs text-gray-600">
																		{method.description}
																	</p>
																	<p className="text-xs text-emerald-600">
																		{method.processingTime}
																	</p>
																</div>
															</div>
														</div>
													</Label>
												</div>
											))}
										</div>
									</RadioGroup>

									{selectedMethod && (
										<div className="p-2 rounded-lg bg-blue-50 border border-blue-100">
											<h4 className="text-xs font-medium text-blue-800 mb-1">
												Payment Instructions for {selectedMethod.label}
											</h4>
											{selectedMethod.value === "bank_transfer" && (
												<div className="text-xs text-blue-700 space-y-1">
													<p>• Bank: {sale.property?.owner?.bankName}</p>
													<p>
														• Account Name: {sale.property?.owner?.firstname}{" "}
														{sale.property?.owner?.lastname}
													</p>
													<p>
														• Account Number:{" "}
														{sale.property?.owner?.bankAccount}
													</p>
													<p>• Amount: {formatCurrency(totalCost)}</p>
													<p>
														• Reference: Unit {sale.unit.unitNumber} Purchase –{" "}
														{sale.property.name}
													</p>
												</div>
											)}
											{selectedMethod.value === "certified_check" && (
												<div className="text-xs text-blue-700 space-y-1">
													<p>
														• Payable to: {sale.property.owner.firstname}{" "}
														{sale.property?.owner?.lastname}
													</p>
													<p>• Amount: {formatCurrency(totalCost)}</p>
													<p>• Memo: Unit {sale.unit.unitNumber} Purchase</p>
													<p>• Deliver to property management office</p>
												</div>
											)}
											{selectedMethod.value === "cash_deposit" && (
												<div className="text-xs text-blue-700 space-y-1">
													<p>
														• Bank:{" "}
														{sale.property?.owner?.bankName ||
															"commercial bank"}
													</p>
													<p>
														• Account: {sale.property?.owner?.bankAccount} ||
														"1000778798767"
													</p>
													<p>
														• Amount: {formatCurrency(totalCost)} || "10000"
													</p>
													<p>• Bring valid ID and deposit slip</p>
												</div>
											)}
										</div>
									)}

									<div className="space-y-2">
										<Label
											htmlFor="referenceNumber"
											className="text-xs font-medium text-gray-700"
										>
											Transaction Reference Number *
										</Label>
										<Input
											id="referenceNumber"
											placeholder="Enter transaction reference or receipt number"
											className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
											value={formData.referenceNumber}
											onChange={(e) =>
												setFormData({
													...formData,
													referenceNumber: e.target.value,
												})
											}
											required
										/>
									</div>
									<div className="space-y-2">
										<Label
											htmlFor="notes"
											className="text-xs font-medium text-gray-700"
										>
											Payment Notes (Optional)
										</Label>
										<Textarea
											id="notes"
											placeholder="Any additional information about the payment..."
											className="min-h-20 border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
											value={formData.notes}
											onChange={(e) =>
												setFormData({ ...formData, notes: e.target.value })
											}
										/>
									</div>
									<div className="space-y-2">
										<Label className="text-xs font-medium text-gray-700">
											Upload Payment Receipt/Screenshot
										</Label>
										<div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center hover:border-gray-300">
											<Receipt className="mx-auto h-8 w-8 text-gray-400 mb-2" />
											<div className="space-y-1">
												<p className="text-sm font-medium text-gray-700">
													Upload payment proof
												</p>
												<p className="text-xs text-gray-500">
													Receipt, screenshot, or bank slip (JPG, PNG, PDF)
												</p>
												<input
													type="file"
													id="receipts"
													accept="image/*,.pdf"
													multiple
													onChange={handleFileUpload}
													className="hidden"
												/>
												<Button
													type="button"
													variant="outline"
													onClick={() =>
														document.getElementById("receipts")?.click()
													}
													className="mt-2 border-gray-300 hover:bg-gray-50 text-sm"
												>
													<Upload className="h-4 w-4 mr-2" />
													Choose Files
												</Button>
											</div>
										</div>
										{formData.receiptImages.length > 0 && (
											<div className="mt-2">
												<p className="text-xs font-medium text-gray-700 mb-1">
													Uploaded Files ({formData.receiptImages.length})
												</p>
												<div className="space-y-1">
													{formData.receiptImages.map((file, index) => (
														<div
															key={index}
															className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
														>
															<span className="text-xs text-gray-600 truncate max-w-[150px]">
																{file.name}
															</span>
															<Badge className="bg-emerald-100 text-emerald-800 text-xs">
																Uploaded
															</Badge>
														</div>
													))}
												</div>
											</div>
										)}
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Sidebar */}
						<div className="xl:col-span-1 space-y-4">
							{/* Payment Summary */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Payment Summary
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Final payment breakdown
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-2">
									<div className="space-y-1">
										<div className="flex justify-between items-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
											<span className="text-xs font-medium text-gray-700">
												Sale Price:
											</span>
											<span className="text-xs font-medium text-emerald-600 truncate max-w-[150px]">
												{formatCurrency(sale.unit.salePrice)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-blue-50 border border-blue-100">
											<span className="text-xs font-medium text-gray-700">
												Title Transfer Fee:
											</span>
											<span className="text-xs font-medium text-blue-600 truncate max-w-[150px]">
												{formatCurrency(sale.agreement.titleTransferFee)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-purple-50 border border-purple-100">
											<span className="text-xs font-medium text-gray-700">
												Legal Fee:
											</span>
											<span className="text-xs font-medium text-purple-600 truncate max-w-[150px]">
												{formatCurrency(sale.agreement.legalFee)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-orange-50 border border-orange-100">
											<span className="text-xs font-medium text-gray-700">
												Registration Fee:
											</span>
											<span className="text-xs font-medium text-orange-600 truncate max-w-[150px]">
												{formatCurrency(sale.agreement.registrationFee)}
											</span>
										</div>
										<div className="border-t pt-2">
											<div className="flex justify-between items-center p-2 rounded-lg bg-gray-50 border border-gray-200">
												<span className="text-sm font-medium text-gray-900">
													Total Amount:
												</span>
												<span className="text-sm font-medium text-purple-600 truncate max-w-[150px]">
													{formatCurrency(totalCost)}
												</span>
											</div>
										</div>
									</div>
									<div className="bg-emerald-50 p-2 rounded-lg border border-emerald-100">
										<h4 className="text-xs font-medium text-emerald-800 mb-1">
											✓ Purchase Agreement Signed
										</h4>
										<p className="text-xs text-emerald-700">
											Your digital purchase agreement has been successfully
											signed and is now active.
										</p>
									</div>
									<div className="bg-yellow-50 p-2 rounded-lg border border-yellow-100">
										<h4 className="text-xs font-medium text-yellow-800 mb-1">
											Payment Verification
										</h4>
										<ul className="text-xs text-yellow-700 space-y-1">
											<li>• Payment verification: 1-48 hours</li>
											<li>• SMS confirmation upon verification</li>
											<li>• Title transfer process begins</li>
											<li>• Legal documentation prepared</li>
										</ul>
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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/sale-agreement`}
							>
								Back to Agreement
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
									<span>Processing Payment...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<CreditCard className="h-4 w-4" />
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
