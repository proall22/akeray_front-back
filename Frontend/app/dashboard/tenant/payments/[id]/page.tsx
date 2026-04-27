"use client";

import { useState, useEffect } from "react";
import {
	CreditCard,
	Download,
	Calendar,
	User,
	Building,
	DollarSign,
	ArrowLeft,
	CheckCircle,
	Clock,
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
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import api from "@/lib/api";
import { useParams } from "next/navigation";

interface Lease {
	id: number;
	tenant: {
		id: string;
		firstname?: string;
		lastname?: string;
		email: string;
		phone: string;
	};
	property: { id: number; name: string };
	unit: { id: number; unitNumber: string };
	startDate: string;
	rentAmount: number;
}

interface Payment {
	id: string;
	tenant: {
		id: string;
		firstname?: string;
		lastname?: string;
		email: string;
		phone: string;
	};
	amount: number;
	paidDate: string | null;
	status:
		| "paid"
		| "pending"
		| "overdue"
		| "partial"
		| "unpaid"
		| "rejected"
		| "due";
	paymentMethod: string | null;
	referenceNumber: string;
	rejectionReason: string;
	lease?: Lease;
}

function formatCurrency(value: number | undefined): string {
	return value !== undefined ? `${value.toLocaleString()} ETB` : "N/A";
}

function getStatusColor(status: string) {
	switch (status) {
		case "paid":
			return "bg-emerald-100 text-emerald-800";
		case "pending":
			return "bg-yellow-100 text-yellow-800";
		case "overdue":
			return "bg-red-100 text-red-800";
		case "partial":
			return "bg-orange-100 text-orange-800";
		case "unpaid":
			return "bg-gray-100 text-gray-800";
		case "rejected":
			return "bg-orange-100 text-orange-800";
		case "due":
			return "bg-yellow-100 text-yellow-800";
		default:
			return "bg-gray-100 text-gray-800";
	}
}

function getStatusIcon(status: string) {
	switch (status) {
		case "paid":
			return <CheckCircle className="h-4 w-4 text-emerald-600" />;
		case "pending":
		case "unpaid":
		case "due":
		case "overdue":
			return <Clock className="h-4 w-4 text-yellow-600" />;
		case "partial":
		case "rejected":
			return <Clock className="h-4 w-4 text-orange-600" />;
		default:
			return <Clock className="h-4 w-4 text-gray-600" />;
	}
}

function getMethodLabel(method: string | null) {
	if (!method) return "N/A";
	switch (method) {
		case "bank_transfer":
			return "Bank Transfer";
		case "cash":
			return "Cash";
		case "mobile_money":
			return "Mobile Money";
		default:
			return method;
	}
}

export default function PaymentDetailsPage() {
	const params = useParams();
	const paymentId = params?.id as string;
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [paymentData, setPaymentData] = useState<Payment | null>(null);

	useEffect(() => {
		if (!paymentId) {
			setError("No payment ID provided.");
			setIsLoading(false);
			return;
		}

		async function fetchPayment() {
			try {
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No access token found");

				const response = await api.get<Payment>(
					`/tenant/payments/${paymentId}`,
					{
						headers: { Authorization: `Bearer ${token}` },
					}
				);

				setPaymentData(response.data);
				setError("");
			} catch (err: any) {
				setError(
					err?.response?.data?.message || "Failed to fetch payment details."
				);
			} finally {
				setIsLoading(false);
			}
		}

		fetchPayment();
	}, [paymentId]);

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
			<div className="space-y-3 p-3">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Payment Details
							</h1>
							<p className="text-sm text-gray-600">
								Complete payment information and receipt
							</p>
							<p className="text-xs text-gray-500">
								Payment ID: {paymentData?.id || "N/A"}
							</p>
						</div>
						<div className="flex flex-wrap gap-2">
							<Button
								variant="outline"
								className="border-gray-300 hover:bg-emerald-50 text-xs"
							>
								<Download className="h-4 w-4 mr-2" />
								Download Receipt
							</Button>
							<Button
								variant="outline"
								className="border-gray-300 hover:bg-blue-50 text-xs"
							>
								<CreditCard className="h-4 w-4 mr-2" />
								Print Receipt
							</Button>
							<Button
								variant="outline"
								asChild
								className="border-gray-300 hover:bg-gray-50 text-xs"
							>
								<Link href="/dashboard/tenant/payments">
									<ArrowLeft className="h-4 w-4 mr-2" />
									Back to Payments
								</Link>
							</Button>
						</div>
					</div>
				</div>

				{error && (
					<Alert variant="destructive" className="mb-3">
						<AlertDescription className="text-xs">{error}</AlertDescription>
					</Alert>
				)}

				{/* Payment Overview */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
					<CardHeader>
						<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
							<CheckCircle className="h-5 w-5 text-emerald-600" />
							<span>Payment Overview</span>
						</CardTitle>
						<CardDescription className="text-xs text-gray-600">
							Summary of the payment
						</CardDescription>
					</CardHeader>
					<CardContent className="p-2">
						<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
							<div className="space-y-1">
								<p className="text-xs font-medium text-gray-600">
									Total Payment Amount
								</p>
								<p className="text-sm font-medium text-gray-900 truncate max-w-[140px]">
									{formatCurrency(paymentData?.amount)}
								</p>
								<p className="text-xs text-gray-600">
									For{" "}
									{paymentData?.lease?.startDate
										? new Date(paymentData.lease.startDate).toLocaleDateString(
												"en-US",
												{ month: "long", year: "numeric" }
										  )
										: "N/A"}
								</p>
							</div>
							<div className="space-y-1">
								<p className="text-xs font-medium text-gray-600">
									Payment Date
								</p>
								<p className="text-sm font-medium text-gray-900">
									{paymentData?.paidDate
										? new Date(paymentData.paidDate).toLocaleDateString()
										: "Not paid"}
								</p>
							</div>
							<div className="space-y-1">
								<p className="text-xs font-medium text-gray-600">
									Payment Method
								</p>
								<p className="text-sm font-medium text-gray-900 truncate max-w-[140px]">
									{getMethodLabel(paymentData?.paymentMethod)}
								</p>
								<p className="text-xs text-gray-600 flex items-center gap-1">
									Ref:{" "}
									<Badge className="bg-yellow-100 text-yellow-800 text-xs truncate max-w-[90px]">
										{paymentData?.referenceNumber || "N/A"}
									</Badge>
								</p>
							</div>
							<div className="space-y-1">
								<p className="text-xs font-medium text-gray-600">Status</p>
								<div className="flex items-center gap-2">
									{getStatusIcon(paymentData?.status || "")}
									<Badge
										className={`${getStatusColor(
											paymentData?.status || ""
										)} text-xs capitalize`}
									>
										{paymentData?.status || "N/A"}
									</Badge>
								</div>
							</div>
						</div>
					</CardContent>
				</Card>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
					{/* Left Column: Tenant Information + Make Payment */}
					<div className="space-y-3 flex flex-col">
						{/* Tenant Information */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
									<User className="h-5 w-5 text-blue-600" />
									<span>Tenant Information</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Details about the tenant who made this payment
								</CardDescription>
							</CardHeader>
							<CardContent className="p-2">
								<div className="space-y-2">
									<div className="p-2 rounded-lg bg-blue-50 border border-blue-100">
										<p className="text-xs font-medium text-gray-900 truncate max-w-[200px]">
											{paymentData?.tenant.firstname}{" "}
											{paymentData?.tenant.lastname}
										</p>
										<p className="text-xs text-gray-600">Tenant</p>
									</div>
									<div className="space-y-2">
										<div className="flex items-center space-x-2">
											<div className="p-1.5 rounded-full bg-emerald-50">
												<User className="h-4 w-4 text-emerald-600" />
											</div>
											<div>
												<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
													{paymentData?.tenant.phone || "N/A"}
												</p>
												<p className="text-xs text-gray-600">Phone</p>
											</div>
										</div>
										<div className="flex items-center space-x-2">
											<div className="p-1.5 rounded-full bg-blue-50">
												<User className="h-4 w-4 text-blue-600" />
											</div>
											<div>
												<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
													{paymentData?.tenant.email || "N/A"}
												</p>
												<p className="text-xs text-gray-600">Email</p>
											</div>
										</div>
									</div>
								</div>
							</CardContent>
						</Card>

						{/* Make Payment (if applicable) */}
						{paymentData &&
							["unpaid", "due", "rejected"].includes(paymentData.status) && (
								<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
									<CardHeader>
										<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
											<CreditCard className="h-5 w-5 text-blue-600" />
											<span>Complete Your Payment</span>
										</CardTitle>
										<CardDescription className="text-xs text-gray-600">
											Proceed to make the payment for this property
										</CardDescription>
									</CardHeader>
									<CardContent className="p-2">
										<div className="text-center">
											<p className="text-xs text-gray-600 mb-2">
												Click below to finish your payment process
											</p>
											<Button
												asChild
												className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs w-full max-w-[200px]"
											>
												<Link
													href={`/dashboard/tenant/payments/new?id=${paymentData.id}`}
												>
													<CreditCard className="h-4 w-4 mr-2" />
													Make Payment
												</Link>
											</Button>
										</div>
									</CardContent>
								</Card>
							)}
					</div>

					{/* Right Column: Property Information + Payment Breakdown + Rejection Reason */}
					<div className="space-y-3">
						{/* Property Information */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
									<Building className="h-5 w-5 text-purple-600" />
									<span>Property Information</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Details about the property for this payment
								</CardDescription>
							</CardHeader>
							<CardContent className="p-2">
								<div className="p-2 rounded-lg bg-purple-50 border border-purple-100">
									<p className="text-xs font-medium text-gray-900 truncate max-w-[200px]">
										{paymentData?.lease?.property?.name || "N/A"}
										<Badge className="ml-2 bg-gray-100 text-gray-600 text-xs">
											ID: {paymentData?.lease?.property?.id || "N/A"}
										</Badge>
									</p>
									<p className="text-xs text-gray-600 mt-1">
										Unit: {paymentData?.lease?.unit?.unitNumber || "N/A"}
									</p>
									<p className="text-xs text-purple-600 font-medium mt-1">
										ID: {paymentData?.lease?.unit?.id || "N/A"}
									</p>
								</div>
							</CardContent>
						</Card>

						{/* Payment Breakdown */}
						<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
							<CardHeader>
								<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
									<DollarSign className="h-5 w-5 text-emerald-600" />
									<span>Payment Breakdown</span>
								</CardTitle>
								<CardDescription className="text-xs text-gray-600">
									Detailed payment calculation
								</CardDescription>
							</CardHeader>
							<CardContent className="p-2 space-y-2">
								<div className="flex justify-between p-2 bg-gray-50 rounded-lg">
									<span className="text-xs font-medium text-gray-600">
										Base Rent
									</span>
									<span className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
										{formatCurrency(paymentData?.lease?.rentAmount)}
									</span>
								</div>
								<Separator />
								<div className="flex justify-between p-2 bg-emerald-50 rounded-lg">
									<span className="text-xs font-medium text-gray-600">
										Total Amount
									</span>
									<span className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
										{formatCurrency(paymentData?.amount)}
									</span>
								</div>
							</CardContent>
						</Card>

						{/* Payment Rejection (if applicable) */}
						{paymentData?.status === "rejected" &&
							paymentData?.rejectionReason && (
								<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
									<CardHeader>
										<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
											<CreditCard className="h-5 w-5 text-orange-600" />
											<span>Rejection Reason</span>
										</CardTitle>
										<CardDescription className="text-xs text-gray-600">
											Additional information about this payment
										</CardDescription>
									</CardHeader>
									<CardContent className="p-2">
										<div className="p-2 rounded-lg bg-orange-50 border border-orange-200">
											<p className="text-xs text-gray-900">
												{paymentData.rejectionReason}
											</p>
										</div>
									</CardContent>
								</Card>
							)}
					</div>
				</div>
			</div>
		</DashboardLayout>
	);
}
