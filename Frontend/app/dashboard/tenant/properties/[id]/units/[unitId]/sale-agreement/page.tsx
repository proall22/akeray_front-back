"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Download,
	ArrowLeft,
	CreditCard,
	CheckCircle,
	Calendar,
	Building,
	Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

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
	};
	unit: {
		id: number;
		unitNumber: string;
		salePrice: number;
		area: string;
		bedrooms: number;
		bathrooms: number;
		status: string;
		size: number;
	};
	agreement: {
		closingDate: string;
		titleTransferFee: number;
		legalFee: number;
		registrationFee: number;
	};
}

const saleTerms = [
	"Purchase price of 3,500,000 ETB for Unit 2B as specified in this agreement",
	"Buyer responsible for title transfer fees, legal fees, and registration costs",
	"Property sold 'as-is' with all existing fixtures and fittings included",
	"Seller guarantees clear title and will provide all necessary documentation",
	"Closing date scheduled for March 1, 2025, subject to financing approval",
	"Property inspection period of 10 days from agreement signing",
	"Buyer has right to withdraw within inspection period with full refund",
	"All utilities and property taxes current as of closing date",
	"Possession of property transferred upon full payment and title registration",
	"Any disputes to be resolved through Ethiopian legal system and courts",
];

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function SaleAgreementPage() {
	const params = useParams();
	const router = useRouter();
	const { toast } = useToast();

	const [sales, setSales] = useState<Sale[]>([]);
	const [error, setError] = useState("");
	const [loading, setLoading] = useState(true);
	const [formData, setFormData] = useState({
		agreeToTerms: false,
		digitalSignature: "",
		confirmDetails: false,
		uploadedDocuments: [] as File[],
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
				setLoading(false);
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
			uploadedDocuments: [...formData.uploadedDocuments, ...files],
		});
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError("");

		if (
			!formData.agreeToTerms ||
			!formData.digitalSignature ||
			!formData.confirmDetails
		) {
			setError("Please complete all required fields and agreements");
			return;
		}

		if (formData.uploadedDocuments.length === 0) {
			setError("Please upload at least one required document.");
			return;
		}

		if (!sale) {
			setError("Sale data not found for this property.");
			return;
		}

		if (sale.status === "confirmed") {
			setError("This sale has already been confirmed.");
			return;
		}

		if (sale.status !== "unpaid" && sale.status !== "pending") {
			setError("This sale has already been occupied by another customer.");
			return;
		}

		try {
			const data = new FormData();
			data.append("agreeToTerms", String(formData.agreeToTerms));
			data.append("digitalSignature", formData.digitalSignature);
			data.append("confirmDetails", String(formData.confirmDetails));
			formData.uploadedDocuments.forEach((file) =>
				data.append("uploadedDocuments", file)
			);

			await api.patch(`/user/sales/${sale.id}/confirm`, data, {
				headers: { "Content-Type": "multipart/form-data" },
			});

			toast({
				title: "Sale Agreement Signed Successfully!",
				description: `Your purchase agreement for ${sale.property.name} has been created.`,
			});

			router.push(
				`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/purchase-payment`
			);
		} catch (err: any) {
			const backendMessage =
				err?.response?.data?.message || "Failed to submit the sale agreement.";
			setError(backendMessage);
		}
	};

	const totalCost = sale
		? (sale.unit?.salePrice ?? 0) +
		  (sale.agreement?.registrationFee ?? 0) +
		  (sale.agreement?.legalFee ?? 0) +
		  (sale.agreement?.titleTransferFee ?? 0)
		: 0;

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading sale agreement...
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
							href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/buy`}
						>
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Application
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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/buy`}
							>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Application
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							Digital Sale Agreement
						</h1>
						<p className="text-sm text-gray-600">
							Review and sign your purchase agreement for Unit{" "}
							{sale.unit.unitNumber}
						</p>
						<p className="text-xs text-gray-500">
							Complete the digital purchase agreement process
						</p>
					</div>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
						{/* Main Content */}
						<div className="xl:col-span-2 space-y-4">
							{/* Sale Overview */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900 flex items-center space-x-2">
										<Building className="h-5 w-5 text-emerald-600" />
										<span>Purchase Agreement Overview</span>
									</CardTitle>
								</CardHeader>
								<CardContent className="p-3">
									<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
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
												Unit Details
											</p>
											<p className="text-sm font-medium text-gray-900">
												{sale.unit.size} m²
											</p>
											<p className="text-xs text-gray-600">
												{sale.unit.bedrooms} bed • {sale.unit.bathrooms} bath
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-600">
												Closing Date
											</p>
											<p className="text-sm font-medium text-blue-600">
												{sale.agreement?.closingDate
													? new Date(
															sale.agreement.closingDate
													  ).toLocaleDateString()
													: "N/A"}
											</p>
											<p className="text-xs text-gray-600">Expected</p>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Sale Terms */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Sale Terms & Conditions
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Please read all terms carefully before signing
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3">
									<div className="space-y-3 max-h-96 overflow-y-auto">
										{saleTerms.map((term, index) => (
											<div
												key={index}
												className="flex items-start space-x-2 p-2 rounded-lg bg-emerald-50 border border-emerald-100"
											>
												<div className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
													<span className="text-xs font-medium text-emerald-600">
														{index + 1}
													</span>
												</div>
												<p className="text-xs text-gray-600 leading-relaxed">
													{term}
												</p>
											</div>
										))}
									</div>
									<div className="mt-4 pt-4 border-t">
										<div className="flex items-start space-x-2">
											<Checkbox
												id="agreeToTerms"
												checked={formData.agreeToTerms}
												onCheckedChange={(checked) =>
													setFormData({
														...formData,
														agreeToTerms: checked as boolean,
													})
												}
												className="mt-0.5"
											/>
											<Label
												htmlFor="agreeToTerms"
												className="text-xs text-gray-600 cursor-pointer leading-relaxed"
											>
												I have read, understood, and agree to all the sale terms
												and conditions listed above. I acknowledge that this
												constitutes a legally binding purchase agreement.
											</Label>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Document Upload */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Required Documents
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Upload necessary documents for the purchase
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="border-2 border-dashed border-gray-200 rounded-lg p-4 text-center hover:border-gray-300">
										<Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
										<div className="space-y-1">
											<p className="text-sm font-medium text-gray-700">
												Upload Supporting Documents
											</p>
											<p className="text-xs text-gray-500">
												ID copy, income proof, bank statements (PDF, JPG, PNG)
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
												className="mt-2 border-gray-300 hover:bg-gray-50 text-sm"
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
														<span className="text-xs text-gray-600 truncate max-w-[200px]">
															{doc.name}
														</span>
														<Badge className="bg-emerald-100 text-emerald-800 text-xs">
															Uploaded
														</Badge>
													</div>
												))}
											</div>
										</div>
									)}
								</CardContent>
							</Card>

							{/* Digital Signature */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Digital Signature
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Sign the purchase agreement digitally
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
									<div className="space-y-1">
										<Label
											htmlFor="digitalSignature"
											className="text-xs font-medium text-gray-700"
										>
											Type Your Full Name as Digital Signature *
										</Label>
										<Input
											id="digitalSignature"
											type="text"
											placeholder="Type your full name here"
											className="w-full border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
											value={formData.digitalSignature}
											onChange={(e) =>
												setFormData({
													...formData,
													digitalSignature: e.target.value,
												})
											}
											required
										/>
										<p className="text-xs text-gray-500">
											By typing your name above, you agree that this serves as
											your legal digital signature for this purchase agreement
										</p>
									</div>
									<div className="flex items-start space-x-2">
										<Checkbox
											id="confirmDetails"
											checked={formData.confirmDetails}
											onCheckedChange={(checked) =>
												setFormData({
													...formData,
													confirmDetails: checked as boolean,
												})
											}
											className="mt-0.5"
										/>
										<Label
											htmlFor="confirmDetails"
											className="text-xs text-gray-600 cursor-pointer leading-relaxed"
										>
											I confirm that all information provided in this
											application is accurate and complete. I understand that
											any false information may result in purchase agreement
											termination and legal consequences.
										</Label>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Sidebar */}
						<div className="xl:col-span-1 space-y-4">
							{/* Cost Summary */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Cost Summary
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Total cost breakdown for purchase
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-2">
									<div className="space-y-2">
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
												{formatCurrency(sale.agreement?.titleTransferFee ?? 0)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-purple-50 border border-purple-100">
											<span className="text-xs font-medium text-gray-700">
												Legal Fee:
											</span>
											<span className="text-xs font-medium text-purple-600 truncate max-w-[150px]">
												{formatCurrency(sale.agreement?.legalFee ?? 0)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-orange-50 border border-orange-100">
											<span className="text-xs font-medium text-gray-700">
												Registration Fee:
											</span>
											<span className="text-xs font-medium text-orange-600 truncate max-w-[150px]">
												{formatCurrency(sale.agreement?.registrationFee ?? 0)}
											</span>
										</div>
										<div className="border-t pt-2">
											<div className="flex justify-between items-center p-2 rounded-lg bg-gray-50 border border-gray-200">
												<span className="text-sm font-medium text-gray-900">
													Total Cost:
												</span>
												<span className="text-sm font-medium text-purple-600 truncate max-w-[150px]">
													{formatCurrency(totalCost)}
												</span>
											</div>
										</div>
									</div>
									<div className="bg-yellow-50 p-2 rounded-lg border border-yellow-100">
										<h4 className="text-xs font-medium text-yellow-800 mb-1">
											Important Notes
										</h4>
										<ul className="text-xs text-yellow-700 space-y-1">
											<li>• Payment required within 48 hours of signing</li>
											<li>• Property inspection period: 10 days</li>
											<li>• Title transfer upon full payment</li>
											<li>• Legal documentation provided</li>
										</ul>
									</div>
								</CardContent>
							</Card>

							{/* Next Steps */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										After Signing
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										What happens next
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-2">
									<div className="flex items-start space-x-2">
										<div className="w-6 h-6 bg-emerald-500 rounded-full flex items-center justify-center flex-shrink-0">
											<span className="text-xs font-medium text-white">1</span>
										</div>
										<div>
											<p className="text-sm font-medium text-gray-700">
												Payment Processing
											</p>
											<p className="text-xs text-gray-600">
												Complete payment for purchase price and fees
											</p>
										</div>
									</div>
									<div className="flex items-start space-x-2">
										<div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center flex-shrink-0">
											<span className="text-xs font-medium text-white">2</span>
										</div>
										<div>
											<p className="text-sm font-medium text-gray-700">
												Property Inspection
											</p>
											<p className="text-xs text-gray-600">
												10-day inspection period begins
											</p>
										</div>
									</div>
									<div className="flex items-start space-x-2">
										<div className="w-6 h-6 bg-purple-500 rounded-full flex items-center justify-center flex-shrink-0">
											<span className="text-xs font-medium text-white">3</span>
										</div>
										<div>
											<p className="text-sm font-medium text-gray-700">
												Title Transfer
											</p>
											<p className="text-xs text-gray-600">
												Legal title transfer and ownership registration
											</p>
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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/buy`}
							>
								Cancel
							</Link>
						</Button>
						<Button
							type="submit"
							className="bg-emerald-600 hover:bg-emerald-700 text-white text-sm"
							disabled={loading}
						>
							{loading ? (
								<div className="flex items-center space-x-2">
									<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
									<span>Processing Agreement...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<FileText className="h-4 w-4" />
									<span>Sign Agreement & Proceed to Payment</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
