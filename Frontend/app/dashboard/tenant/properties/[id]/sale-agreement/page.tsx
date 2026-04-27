"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	ArrowLeft,
	CreditCard,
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
import api from "@/lib/api";

interface Sale {
	unit: any;
	id: string;
	propertyId: number;
	unitId?: number;
	fullName: string;
	phone: string;
	email: string;
	salePrice: number;
	status: string;
	property: {
		id: number;
		name: string;
		address: string;
		salePrice?: number;
		squareMeters?: number;
		yearBuilt: number;
		type: string;
		pricePerUnit: number;
		bathrooms: number;
		bedrooms: number;
	};
	agreement: {
		closingDate: string;
		titleTransferFee: number;
		legalFee: number;
		registrationFee: number;
	};
}

function formatCurrency(value: number | undefined): string {
	return value !== undefined ? `${value.toLocaleString()} ETB` : "N/A";
}

export default function SaleAgreementPage() {
	const params = useParams() as { id?: string; unitId?: string };
	const router = useRouter();
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState("");
	const [errors, setErrors] = useState<{
		agreeToTerms?: string;
		digitalSignature?: string;
		confirmDetails?: string;
		uploadedDocuments?: string;
	}>({});
	const [sales, setSales] = useState<Sale[]>([]);
	const [formData, setFormData] = useState({
		agreeToTerms: false,
		digitalSignature: "",
		confirmDetails: false,
		uploadedDocuments: [] as File[],
	});

	const sale = sales.find((s) => s.propertyId.toString() === params.id);

	useEffect(() => {
		async function fetchSales() {
			const token =
				localStorage.getItem("token") || localStorage.getItem("accessToken");
			if (!token) {
				setError("You must be logged in to view this data.");
				setLoading(false);
				return;
			}

			try {
				const response = await api.get<Sale[]>("/user/sales", {
					headers: { Authorization: `Bearer ${token}` },
				});
				setSales(response.data);
				setError("");
			} catch (err: any) {
				setError(
					err.response?.data?.message || "Failed to load sale agreement data."
				);
			} finally {
				setLoading(false);
			}
		}

		fetchSales();
	}, []);

	const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(e.target.files || []);
		setFormData({
			...formData,
			uploadedDocuments: [...formData.uploadedDocuments, ...files],
		});
		setErrors((prev) => ({ ...prev, uploadedDocuments: "" }));
	};

	const handleChange = (
		e:
			| React.ChangeEvent<HTMLInputElement>
			| { name: string; value: string | boolean }
	) => {
		const { name, value } = "target" in e ? e.target : e;
		setFormData((prev) => ({ ...prev, [name]: value }));
		setErrors((prev) => ({ ...prev, [name]: "" }));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setLoading(true);
		setError("");
		setErrors({});

		const newErrors: typeof errors = {};
		if (!formData.agreeToTerms)
			newErrors.agreeToTerms = "Please agree to the terms and conditions.";
		if (!formData.digitalSignature.trim())
			newErrors.digitalSignature = "Please enter your digital signature.";
		if (!formData.confirmDetails)
			newErrors.confirmDetails = "Please confirm the provided information.";
		if (formData.uploadedDocuments.length === 0)
			newErrors.uploadedDocuments = "Please upload at least one document.";

		if (Object.keys(newErrors).length > 0) {
			setErrors(newErrors);
			setLoading(false);
			return;
		}

		if (!sale) {
			setError("Sale data not found for this property.");
			setLoading(false);
			return;
		}

		if (sale.status === "confirmed") {
			setError("This sale has already been confirmed.");
			setLoading(false);
			return;
		}

		if (sale.status !== "unpaid" && sale.status !== "pending") {
			setError("This sale is not available for confirmation.");
			setLoading(false);
			return;
		}

		const token =
			localStorage.getItem("token") || localStorage.getItem("accessToken");
		if (!token) {
			setError("You must be logged in.");
			setLoading(false);
			return;
		}

		try {
			const totalCost =
				(sale.salePrice ?? 0) +
				(sale.agreement?.registrationFee ?? 0) +
				(sale.agreement?.legalFee ?? 0) +
				(sale.agreement?.titleTransferFee ?? 0);

			const data = new FormData();
			data.append("agreeToTerms", String(formData.agreeToTerms));
			data.append("digitalSignature", formData.digitalSignature);
			data.append("confirmDetails", String(formData.confirmDetails));
			data.append("totalCost", totalCost.toString());
			formData.uploadedDocuments.forEach((file) =>
				data.append("uploadedDocuments", file)
			);

			await api.patch(`/user/sales/${sale.id}/confirm`, data, {
				headers: {
					"Content-Type": "multipart/form-data",
					Authorization: `Bearer ${token}`,
				},
			});

			router.push(
				`/dashboard/tenant/properties/${sale.propertyId}/purchase-payment`
			);
		} catch (err: any) {
			setError(
				err.response?.data?.message || "Failed to submit the sale agreement."
			);
		} finally {
			setLoading(false);
		}
	};

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">
						Loading sale agreement details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	const totalCost = sale
		? (sale.salePrice ?? 0) +
		  (sale.agreement?.registrationFee ?? 0) +
		  (sale.agreement?.legalFee ?? 0) +
		  (sale.agreement?.titleTransferFee ?? 0)
		: 0;

	const saleTerms = [
		`Purchase price of ${formatCurrency(sale?.salePrice)} for ${
			sale?.unit?.id ? `Unit ${sale.unit.id}` : sale?.property.name
		} as specified in this agreement`,
		"Buyer responsible for title transfer fees, legal fees, and registration costs",
		"Property sold 'as-is' with all existing fixtures and fittings included",
		"Seller guarantees clear title and will provide all necessary documentation",
		`Closing date scheduled for ${
			sale?.agreement?.closingDate
				? new Date(sale.agreement.closingDate).toLocaleDateString()
				: "TBD"
		}, subject to financing approval`,
		"Property inspection period of 10 days from agreement signing",
		"Buyer has right to withdraw within inspection period with full refund",
		"All utilities and property taxes current as of closing date",
		"Possession of property transferred upon full payment and title registration",
		"Any disputes to be resolved through Ethiopian legal system and courts",
	];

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
										? `/dashboard/tenant/properties/${params.id}/units/${params.unitId}/buy`
										: `/dashboard/tenant/properties/${params.id}/buy`
								}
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
							Review and sign your purchase agreement for{" "}
							{sale ? sale.property.name : "Property"}
						</p>
						<p className="text-xs text-gray-500">
							Complete the digital purchase agreement process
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
						{/* Main Content */}
						<div className="xl:col-span-2 space-y-4">
							{/* Sale Overview */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<Building className="h-5 w-5 text-emerald-600" />
										<span>Purchase Agreement Overview</span>
									</CardTitle>
								</CardHeader>
								<CardContent className="p-3">
									<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-500">
												Property & Unit
											</p>
											<p className="text-sm font-medium text-gray-900 truncate max-w-[150px]">
												{sale?.property.name || "N/A"}
											</p>
											{sale?.unit?.id && (
												<p className="text-xs text-gray-600 truncate max-w-[150px]">
													Unit ID: {sale.unit.id}
												</p>
											)}
											<p className="text-xs text-gray-600 truncate max-w-[150px]">
												Property ID: {sale?.property.id || "N/A"}
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-500">
												Sale Price
											</p>
											<p className="text-sm font-medium text-emerald-600 truncate max-w-[150px]">
												{formatCurrency(sale?.salePrice)}
											</p>
											<p className="text-xs text-gray-600 truncate max-w-[150px]">
												{formatCurrency(
													sale?.property.squareMeters
														? sale.salePrice / sale.property.squareMeters
														: undefined
												)}
												/sqm
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-500">
												Property Details
											</p>
											<p className="text-xs text-gray-600">
												<span className="text-yellow-600 font-medium">
													{sale?.property.bedrooms || "N/A"}
												</span>{" "}
												Bedrooms
											</p>
											<p className="text-xs text-gray-600">
												<span className="text-yellow-600 font-medium">
													{sale?.property.bathrooms || "N/A"}
												</span>{" "}
												Bathrooms
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-500">
												Closing Date
											</p>
											<p className="text-sm font-medium text-blue-600 truncate max-w-[150px]">
												{sale?.agreement?.closingDate
													? new Date(
															sale.agreement.closingDate
													  ).toLocaleDateString()
													: "TBD"}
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
								<CardContent className="p-3 space-y-3">
									<div className="space-y-2 max-h-96 overflow-y-auto">
										{saleTerms.map((term, index) => (
											<div
												key={index}
												className="flex items-start space-x-2 p-2 rounded-lg bg-blue-50 border border-blue-100"
											>
												<div className="w-5 h-5 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
													<span className="text-xs font-medium text-blue-600">
														{index + 1}
													</span>
												</div>
												<p className="text-xs text-gray-700 leading-relaxed truncate max-w-[300px]">
													{term}
												</p>
											</div>
										))}
									</div>
									<div className="pt-3 border-t border-gray-200">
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
												I have read, understood, and agree to all the sale terms
												and conditions listed above. I acknowledge that this
												constitutes a legally binding purchase agreement.
											</Label>
										</div>
										{errors.agreeToTerms && (
											<p className="text-xs text-red-600">
												{errors.agreeToTerms}
											</p>
										)}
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
									<div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-emerald-400 transition-shadow duration-200">
										<Upload className="mx-auto h-8 w-8 text-gray-400 mb-2" />
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-700">
												Upload Supporting Documents
											</p>
											<p className="text-xs text-gray-600">
												ID copy, income proof, bank statements (PDF, JPG, PNG)
											</p>
											{errors.uploadedDocuments && (
												<p className="text-xs text-red-600">
													{errors.uploadedDocuments}
												</p>
											)}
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
												className="border-gray-300 hover:bg-emerald-50 text-sm mt-2"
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
											<div className="space-y-1">
												{formData.uploadedDocuments.map((doc, index) => (
													<div
														key={index}
														className="flex items-center justify-between p-2 bg-gray-50 rounded-lg"
													>
														<span className="text-xs text-gray-700 truncate max-w-[200px]">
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
									<div className="space-y-1">
										<Label
											htmlFor="digitalSignature"
											className="text-xs font-medium text-gray-700"
										>
											Type Your Full Name as Digital Signature *
										</Label>
										{errors.digitalSignature && (
											<p className="text-xs text-red-600">
												{errors.digitalSignature}
											</p>
										)}
										<Input
											id="digitalSignature"
											name="digitalSignature"
											type="text"
											placeholder="Type your full name here"
											className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
											value={formData.digitalSignature}
											onChange={handleChange}
											required
										/>
										<p className="text-xs text-gray-600">
											By typing your name above, you agree that this serves as
											your legal digital signature for this purchase agreement
										</p>
									</div>
									<div className="flex items-start space-x-2">
										<Checkbox
											id="confirmDetails"
											name="confirmDetails"
											checked={formData.confirmDetails}
											onCheckedChange={(checked) =>
												handleChange({
													name: "confirmDetails",
													value: checked as boolean,
												})
											}
											className="mt-1"
										/>
										<Label
											htmlFor="confirmDetails"
											className="text-xs text-gray-700 cursor-pointer leading-relaxed"
										>
											I confirm that all information provided in this
											application is accurate and complete. I understand that
											any false information may result in purchase agreement
											termination and legal consequences.
										</Label>
									</div>
									{errors.confirmDetails && (
										<p className="text-xs text-red-600">
											{errors.confirmDetails}
										</p>
									)}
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
									<div className="space-y-1">
										<div className="flex justify-between items-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
											<span className="text-xs font-medium text-emerald-700">
												Sale Price:
											</span>
											<span className="text-xs font-medium text-emerald-600 truncate max-w-[150px]">
												{formatCurrency(sale?.salePrice)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-blue-50 border border-blue-100">
											<span className="text-xs font-medium text-blue-700">
												Title Transfer Fee:
											</span>
											<span className="text-xs font-medium text-blue-600 truncate max-w-[150px]">
												{formatCurrency(sale?.agreement?.titleTransferFee)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-purple-50 border border-purple-100">
											<span className="text-xs font-medium text-purple-700">
												Legal Fee:
											</span>
											<span className="text-xs font-medium text-purple-600 truncate max-w-[150px]">
												{formatCurrency(sale?.agreement?.legalFee)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-orange-50 border border-orange-100">
											<span className="text-xs font-medium text-orange-700">
												Registration Fee:
											</span>
											<span className="text-xs font-medium text-orange-600 truncate max-w-[150px]">
												{formatCurrency(sale?.agreement?.registrationFee)}
											</span>
										</div>
										<div className="border-t pt-2 mt-2 border-gray-200">
											<div className="flex justify-between items-center p-2 rounded-lg bg-purple-50 border border-purple-100">
												<span className="text-xs font-medium text-gray-900">
													Total Cost:
												</span>
												<span className="text-xs font-medium text-purple-600 truncate max-w-[150px]">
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
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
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
										<div className="w-6 h-6 bg-emerald-600 rounded-full flex items-center justify-center flex-shrink-0">
											<span className="text-xs font-medium text-white">1</span>
										</div>
										<div>
											<p className="text-xs font-medium text-gray-700">
												Payment Processing
											</p>
											<p className="text-xs text-gray-600">
												Complete payment for purchase price and fees
											</p>
										</div>
									</div>
									<div className="flex items-start space-x-2">
										<div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
											<span className="text-xs font-medium text-white">2</span>
										</div>
										<div>
											<p className="text-xs font-medium text-gray-700">
												Property Inspection
											</p>
											<p className="text-xs text-gray-600">
												10-day inspection period begins
											</p>
										</div>
									</div>
									<div className="flex items-start space-x-2">
										<div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
											<span className="text-xs font-medium text-white">3</span>
										</div>
										<div>
											<p className="text-xs font-medium text-gray-700">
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
								href={
									params.unitId
										? `/dashboard/tenant/properties/${params.id}/units/${params.unitId}/buy`
										: `/dashboard/tenant/properties/${params.id}/buy`
								}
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
