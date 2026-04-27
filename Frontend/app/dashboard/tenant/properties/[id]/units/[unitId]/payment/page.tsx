"use client";

import React, { useState, useEffect, FormEvent } from "react";
import { CreditCard, ArrowLeft, Building } from "lucide-react";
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
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

interface Owner {
	firstname: string;
	lastname: string;
	bankName: string;
	bankAccount: string;
	phone: string;
}

interface Property {
	id: string;
	name: string;
	owner: Owner;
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
	tenantId?: number;
	unitId?: number;
}

const paymentMethods = [
	{
		value: "bank_transfer",
		label: "Bank Transfer",
		icon: "🏦",
		description: "Transfer to property owner's bank account",
		processingTime: "1-2 business days verification",
	},
	{
		value: "mobile_money",
		label: "Mobile Money",
		icon: "📱",
		description: "CBE Birr, M-Birr, HelloCash",
		processingTime: "Instant verification with screenshot",
	},
];

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function CompletePaymentPage() {
	const params = useParams() as { id?: string; unitId?: string };
	const router = useRouter();
	const { toast } = useToast();
	const [property, setProperty] = useState<Property | null>(null);
	const [unit, setUnit] = useState<Unit | null>(null);
	const [lease, setLease] = useState<Lease | null>(null);
	const [isLoading, setIsLoading] = useState(false);
	const [loadingData, setLoadingData] = useState(true);
	const [error, setError] = useState("");
	const [formData, setFormData] = useState({
		paymentMethod: "",
		referenceNumber: "",
		notes: "",
	});

	const selectedMethod = paymentMethods.find(
		(m) => m.value === formData.paymentMethod
	);

	const totalAmount = (unit?.monthlyRent ?? 0) + (unit?.deposit ?? 0);

	useEffect(() => {
		async function fetchLeaseData() {
			if (!params.id || !params.unitId) {
				setError("Invalid property or unit ID.");
				setLoadingData(false);
				return;
			}

			try {
				const token = localStorage.getItem("accessToken");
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
			} catch (error: any) {
				setError(
					error?.response?.data?.message || "Failed to load lease information."
				);
			} finally {
				setLoadingData(false);
			}
		}

		fetchLeaseData();
	}, [params.id, params.unitId]);

	const handleSubmit = async (e: FormEvent) => {
		e.preventDefault();

		if (!formData.paymentMethod) {
			setError("Please select a payment method.");
			setIsLoading(false);
			return;
		}

		if (!params.id || !params.unitId) {
			setError("Invalid property or unit ID.");
			setIsLoading(false);
			return;
		}

		setIsLoading(true);
		setError("");

		try {
			const token = localStorage.getItem("accessToken");
			if (!token) {
				setError("Access token not found.");
				setIsLoading(false);
				return;
			}

			const paymentPayload = {
				leaseId: lease?.id,
				propertyId: Number(params.id),
				unitId: Number(params.unitId),
				amount: totalAmount,
				paymentMethod: formData.paymentMethod,
				status: "pending",
				referenceNumber: formData.referenceNumber,
				notes: formData.notes,
				date: new Date().toISOString(),
			};

			await api.post(
				`/properties/${params.id}/units/${params.unitId}/payment`,
				paymentPayload,
				{
					headers: {
						Authorization: `Bearer ${token}`,
					},
				}
			);

			toast({
				title: "Payment Submitted Successfully!",
				description: `Your payment of ${formatCurrency(
					totalAmount
				)} has been submitted for verification.`,
			});

			router.push(`/dashboard/tenant/payments`);
		} catch (error: any) {
			setError(
				error?.response?.data?.message ||
					"Failed to submit payment. Please try again."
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
					<p className="mt-4 text-sm text-gray-600">
						Loading payment details...
					</p>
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
						{error || "Failed to load lease information."}
					</p>
					<Button
						variant="outline"
						asChild
						className="mt-4 border-gray-300 hover:bg-gray-50 text-sm"
					>
						<Link
							href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/lease`}
						>
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Lease Agreement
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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/lease`}
							>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Lease Agreement
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							Complete Payment
						</h1>
						<p className="text-sm text-gray-600">
							Pay for Unit {unit.unitNumber} to finalize your lease
						</p>
						<p className="text-xs text-gray-500">
							Submit payment for first month rent and security deposit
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
												{property.name}
											</p>
											<p className="text-xs text-gray-600">
												Unit {unit.unitNumber}
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-600">
												Payment Breakdown
											</p>
											<p className="text-xs text-gray-600">
												Rent: {formatCurrency(unit.monthlyRent)}
											</p>
											<p className="text-xs text-gray-600">
												Deposit: {formatCurrency(unit.deposit)}
											</p>
										</div>
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-600">
												Total Amount
											</p>
											<p className="text-sm font-medium text-emerald-600 truncate max-w-[150px]">
												{formatCurrency(totalAmount)}
											</p>
											<p className="text-xs text-gray-600">Due immediately</p>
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
										onValueChange={(value) =>
											setFormData({ ...formData, paymentMethod: value })
										}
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

									{selectedMethod && property.owner && (
										<div className="p-2 rounded-lg bg-blue-50 border border-blue-100">
											<h4 className="text-xs font-medium text-blue-800 mb-1">
												Payment Instructions for {selectedMethod.label}
											</h4>
											{selectedMethod.value === "bank_transfer" && (
												<div className="text-xs text-blue-700 space-y-1">
													<p>• Bank: {property.owner.bankName}</p>
													<p>
														• Account Name:{" "}
														{`${property.owner.firstname} ${property.owner.lastname}`.trim()}
													</p>
													<p>• Account Number: {property.owner.bankAccount}</p>
													<p>• Amount: {formatCurrency(totalAmount)}</p>
													<p>
														• Reference: Unit {unit.unitNumber} -{" "}
														{property.name}
													</p>
												</div>
											)}
											{selectedMethod.value === "mobile_money" && (
												<div className="text-xs text-blue-700 space-y-1">
													<p>• CBE Birr: {property.owner.phone}</p>
													<p>• M-Birr: {property.owner.phone}</p>
													<p>• Amount: {formatCurrency(totalAmount)}</p>
													<p>• Reference: Unit {unit.unitNumber} - Your Name</p>
													<p>
														• Please take a screenshot of the transaction for
														verification
													</p>
												</div>
											)}
										</div>
									)}

									<div className="space-y-2">
										<Label
											htmlFor="referenceNumber"
											className="text-xs font-medium text-gray-700"
										>
											Transaction Reference Number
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
										<div className="border-t pt-2">
											<div className="flex justify-between items-center p-2 rounded-lg bg-gray-50 border border-gray-200">
												<span className="text-sm font-medium text-gray-900">
													Total Amount:
												</span>
												<span className="text-sm font-medium text-emerald-600 truncate max-w-[150px]">
													{formatCurrency(totalAmount)}
												</span>
											</div>
										</div>
									</div>
									<div className="bg-emerald-50 p-2 rounded-lg border border-emerald-100">
										<h4 className="text-xs font-medium text-emerald-800 mb-1">
											✓ Lease Agreement Signed
										</h4>
										<p className="text-xs text-emerald-700">
											Your digital lease agreement has been successfully signed
											and is now active.
										</p>
									</div>
									<div className="bg-yellow-50 p-2 rounded-lg border border-yellow-100">
										<h4 className="text-xs font-medium text-yellow-800 mb-1">
											Payment Verification
										</h4>
										<ul className="text-xs text-yellow-700 space-y-1">
											<li>• Payment verification: 1-24 hours</li>
											<li>• SMS confirmation upon verification</li>
											<li>• Key collection details will be sent</li>
											<li>• Move-in inspection scheduled</li>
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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/lease`}
							>
								Back to Lease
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
