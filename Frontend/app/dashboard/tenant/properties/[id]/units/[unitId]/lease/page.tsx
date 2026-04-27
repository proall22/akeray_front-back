"use client";

import { useState, useEffect } from "react";
import { FileText, ArrowLeft, Building } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

const leaseTerms = [
	"Monthly rent payment due on the 1st of each month",
	"Security deposit required before move-in",
	"30-day written notice required for lease termination",
	"Late payment fee applies after grace period",
	"Tenant responsible for utilities (electricity, water, internet)",
	"No pets allowed without written permission",
	"Maintenance requests must be submitted through the system",
	"Lease automatically renewable with mutual agreement",
	"No subletting or unauthorized occupants allowed",
	"Property must be returned in original condition (normal wear and tear excepted)",
];

interface Property {
	id: number;
	name: string;
	address: string;
}

interface Unit {
	id: string;
	unitNumber: string;
	monthlyRent: number;
	deposit: number;
}

interface Lease {
	id: string;
	startDate: string;
	endDate: string;
	duration: string;
	paymentDueDate: number;
	lateFee: number;
	noticePeriod: number;
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function OnlineLeaseAgreementPage() {
	const params = useParams();
	const router = useRouter();
	const { toast } = useToast();
	const tenantId = params.tenantId;
	const [isLoading, setIsLoading] = useState(false);
	const [loadingData, setLoadingData] = useState(true);
	const [error, setError] = useState("");
	const [property, setProperty] = useState<Property | null>(null);
	const [unit, setUnit] = useState<Unit | null>(null);
	const [lease, setLease] = useState<Lease | null>(null);
	const [formData, setFormData] = useState({
		agreeToTerms: false,
		digitalSignature: "",
		confirmDetails: false,
	});

	useEffect(() => {
		async function fetchLeaseData() {
			if (!params.id || !params.unitId) {
				setError("Invalid property or unit ID.");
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
				headers: {
					Authorization: `Bearer ${token}`,
				},
			};

			try {
				const [propertyRes, unitRes, leaseRes] = await Promise.all([
					api.get<Property>(`/tenant/properties/${params.id}`, config),
					api.get<Unit>(
						`/properties/${params.id}/units/${params.unitId}`,
						config
					),
					api.get<Lease>(
						`/properties/${params.id}/units/${params.unitId}/lease`,
						config
					),
				]);

				setProperty(propertyRes.data);
				setUnit(unitRes.data);
				setLease(leaseRes.data);
				setError("");
			} catch (err: any) {
				setError(
					err.response?.data?.message || "Failed to load lease information."
				);
			} finally {
				setLoadingData(false);
			}
		}

		fetchLeaseData();
	}, [params.id, params.unitId]);

	const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
		const { name, value, type, checked } = e.target;
		setFormData((prev) => ({
			...prev,
			[name]: type === "checkbox" ? checked : value,
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		if (
			!formData.agreeToTerms ||
			!formData.digitalSignature.trim() ||
			!formData.confirmDetails
		) {
			setError("Please complete all required fields and agreements.");
			setIsLoading(false);
			return;
		}

		const token =
			localStorage.getItem("token") || localStorage.getItem("accessToken");
		if (!token) {
			setError("You must be logged in to submit the lease agreement.");
			setIsLoading(false);
			return;
		}

		const config = {
			headers: {
				Authorization: `Bearer ${token}`,
			},
		};

		try {
			await api.post(
				`/properties/${params.id}/units/${params.unitId}/lease/sign`,
				{ digitalSignature: formData.digitalSignature },
				config
			);

			toast({
				title: "Lease Agreement Signed Successfully!",
				description: `Your lease for Unit ${unit?.unitNumber} has been created successfully.`,
			});

			router.push(
				`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/payment`
			);
		} catch (err: any) {
			setError(
				err.response?.data?.message || "Failed to submit lease agreement."
			);
		} finally {
			setIsLoading(false);
		}
	};

	if (loadingData) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading lease details...</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error || !property || !unit || !lease) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-red-600" />
					<p className="mt-4 text-sm text-red-600">
						{error || "Failed to load lease data."}
					</p>
					<Button
						variant="outline"
						asChild
						className="mt-4 border-gray-300 hover:bg-gray-50 text-sm"
					>
						<Link
							href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/rent`}
						>
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Application
						</Link>
					</Button>
				</div>
			</DashboardLayout>
		);
	}

	const totalAmount = unit.monthlyRent + unit.deposit;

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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/rent`}
							>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Application
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							Digital Lease Agreement
						</h1>
						<p className="text-sm text-gray-600">
							Review and sign your lease agreement for Unit {unit.unitNumber}
						</p>
						<p className="text-xs text-gray-500">
							Complete the digital lease signing process
						</p>
					</div>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
						{/* Main Content */}
						<div className="xl:col-span-2 space-y-4">
							{/* Lease Overview */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
										<Building className="h-5 w-5 text-emerald-600" />
										<span>Lease Agreement Overview</span>
									</CardTitle>
								</CardHeader>
								<CardContent className="p-3">
									<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-500">
												Property & Unit
											</p>
											<p className="text-sm font-medium text-gray-900 truncate max-w-[150px]">
												{property.name}
											</p>
											<p className="text-xs text-gray-600">
												Unit {unit.unitNumber}
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-500">
												Lease Period
											</p>
											<p className="text-sm font-medium text-gray-900">
												{lease.startDate
													? new Date(lease.startDate).toLocaleDateString()
													: "N/A"}
											</p>
											<p className="text-xs text-gray-600">
												to{" "}
												{lease.endDate
													? new Date(lease.endDate).toLocaleDateString()
													: "N/A"}
											</p>
											<p className="text-xs text-gray-600 truncate max-w-[150px]">
												Lease ID: {lease.id}
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-500">
												Monthly Rent
											</p>
											<p className="text-sm font-medium text-emerald-600 truncate max-w-[150px]">
												{formatCurrency(unit.monthlyRent)}
											</p>
											<p className="text-xs text-gray-600">
												Due on {lease.paymentDueDate}
												{lease.paymentDueDate === 1 ? "st" : "th"} of month
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-500">
												Security Deposit
											</p>
											<p className="text-sm font-medium text-blue-600 truncate max-w-[150px]">
												{formatCurrency(unit.deposit)}
											</p>
											<p className="text-xs text-gray-600">Refundable</p>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Lease Terms */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Lease Terms & Conditions
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Please read all terms carefully before signing
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3">
									<div className="space-y-2 max-h-80 overflow-y-auto">
										{leaseTerms.map((term, index) => (
											<div
												key={index}
												className="flex items-start space-x-2 p-2 rounded-lg bg-blue-50 border border-blue-100"
											>
												<div className="w-5 h-5 rounded-full bg-blue-200 flex items-center justify-center flex-shrink-0">
													<span className="text-xs font-medium text-blue-600">
														{index + 1}
													</span>
												</div>
												<p className="text-xs text-gray-700 leading-relaxed">
													{term}
												</p>
											</div>
										))}
									</div>
									<div className="mt-4 pt-4 border-t border-gray-200">
										<div className="flex items-start space-x-2">
											<Checkbox
												id="agreeToTerms"
												name="agreeToTerms"
												checked={formData.agreeToTerms}
												onCheckedChange={(checked) =>
													setFormData({
														...formData,
														agreeToTerms: checked as boolean,
													})
												}
												className="mt-1"
											/>
											<Label
												htmlFor="agreeToTerms"
												className="text-xs text-gray-700 cursor-pointer leading-relaxed"
											>
												I have read, understood, and agree to all the lease
												terms and conditions listed above. I acknowledge that
												this constitutes a legally binding agreement.
											</Label>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Digital Signature */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Digital Signature
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Sign the lease agreement digitally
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
										<input
											id="digitalSignature"
											name="digitalSignature"
											type="text"
											placeholder="Type your full name here"
											className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:border-emerald-500 focus:outline-none bg-gray-50 text-sm"
											value={formData.digitalSignature}
											onChange={handleChange}
											required
										/>
										<p className="text-xs text-gray-500">
											By typing your name above, you agree that this serves as
											your legal digital signature
										</p>
									</div>
									<div className="flex items-start space-x-2">
										<Checkbox
											id="confirmDetails"
											name="confirmDetails"
											checked={formData.confirmDetails}
											onCheckedChange={(checked) =>
												setFormData({
													...formData,
													confirmDetails: checked as boolean,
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
											any false information may result in lease termination.
										</Label>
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
										Amount due upon lease signing
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-2">
									<div className="space-y-1">
										<div className="flex justify-between items-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
											<span className="text-xs font-medium text-gray-700">
												First Month Rent:
											</span>
											<span className="text-xs font-medium text-emerald-600 truncate max-w-[150px]">
												{formatCurrency(unit.monthlyRent)}
											</span>
										</div>
										<div className="flex justify-between items-center p-2 rounded-lg bg-blue-50 border border-blue-100">
											<span className="text-xs font-medium text-gray-700">
												Security Deposit:
											</span>
											<span className="text-xs font-medium text-blue-600 truncate max-w-[150px]">
												{formatCurrency(unit.deposit)}
											</span>
										</div>
										<div className="border-t pt-2 mt-2 border-gray-200">
											<div className="flex justify-between items-center p-2 rounded-lg bg-purple-50 border border-purple-100">
												<span className="text-xs font-medium text-gray-700">
													Total Amount:
												</span>
												<span className="text-xs font-medium text-purple-600 truncate max-w-[150px]">
													{formatCurrency(totalAmount)}
												</span>
											</div>
										</div>
									</div>
									<div className="bg-yellow-50 p-2 rounded-lg border border-yellow-100">
										<h4 className="text-xs font-medium text-yellow-800 mb-1">
											Important Notes
										</h4>
										<ul className="text-xs text-yellow-700 space-y-1">
											<li>• Payment required within 24 hours of signing</li>
											<li>• Security deposit is fully refundable</li>
											<li>
												• Keys will be provided after payment confirmation
											</li>
											<li>• Move-in inspection will be scheduled</li>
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
												Complete payment for first month rent and deposit
											</p>
										</div>
									</div>
									<div className="flex items-start space-x-2">
										<div className="w-6 h-6 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
											<span className="text-xs font-medium text-white">2</span>
										</div>
										<div>
											<p className="text-xs font-medium text-gray-700">
												Lease Activation
											</p>
											<p className="text-xs text-gray-600">
												Your lease will be activated and added to your dashboard
											</p>
										</div>
									</div>
									<div className="flex items-start space-x-2">
										<div className="w-6 h-6 bg-purple-600 rounded-full flex items-center justify-center flex-shrink-0">
											<span className="text-xs font-medium text-white">3</span>
										</div>
										<div>
											<p className="text-xs font-medium text-gray-700">
												Key Collection
											</p>
											<p className="text-xs text-gray-600">
												Schedule key pickup and move-in inspection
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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/rent`}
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
									<span>Processing Lease...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<FileText className="h-4 w-4" />
									<span>Sign Lease & Proceed to Payment</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
