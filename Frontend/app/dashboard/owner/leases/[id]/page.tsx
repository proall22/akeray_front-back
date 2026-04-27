"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	Download,
	Calendar,
	User,
	Building,
	DollarSign,
	ArrowLeft,
	Edit,
	Phone,
	Mail,
	CheckCircle,
	Clock,
	AlertCircle,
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	Table,
	TableBody,
	TableCell,
	TableHead,
	TableHeader,
	TableRow,
} from "@/components/ui/table";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";

type Lease = {
	id: string;
	startDate: string;
	endDate: string;
	rentAmount: string;
	status: string;
	payment: Payment[];
	noticePeriod: string;
	tenant: {
		firstname: string;
		lastname: string;
		profileImage?: string;
		email: string;
		phone: string;
		occupation: string;
		emergencyContact: string;
	};
	property: {
		id: number;
		name: string;
		address: string;
		squareMeters: number;
		monthlyRent: number;
		deposit: number;
		status: "occupied" | "vaccunt";
		bedrooms: number;
		bathrooms: number;
		unit: {
			id: number;
			unitNumber: string;
			monthlyRent: number;
			deposit: number;
			bedrooms: number;
			bathrooms: number;
		};
		city: string;
		images: string[];
		ownerId?: number;
	};
	unit: {
		id: number;
		unitNumber: string;
		monthlyRent: number;
		bedrooms: number;
		bathrooms: number;
		deposit: number;
		status: "occupied" | "vaccunt";
	};
	documents?: {
		id: string;
		name: string;
		type: string;
		size: string;
		date: string;
		url?: string;
	}[];
};

type Owner = {
	id: number;
	firstname: string;
	lastname: string;
	email: string;
	phone: string;
};

interface Unit {
	id: string;
	unitNumber: string;
	monthlyRent: number;
	deposit: number;
}

interface Payment {
	id: string;
	month: string;
	amount: number;
	leaseId: string;
	referenceNumber: string;
	paidDate: string | null;
	endDate: string | null;
	status: "paid" | "due" | "overdue" | "partial";
	paymentMethod: string | null;
	property: string;
	unit: Unit[];
	notes: string;
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

function formatDate(dateString?: string) {
	if (!dateString) return "N/A";
	const date = new Date(dateString);
	const day = String(date.getDate()).padStart(2, "0");
	const month = String(date.getMonth() + 1).padStart(2, "0");
	const year = date.getFullYear();
	return `${day}-${month}-${year}`;
}

export default function LeaseDetailsPage() {
	const [payments, setPayments] = useState<Payment[]>([]);
	const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [ownerData, setOwnerData] = useState<Owner | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const params = useParams();

	const leaseTerms = [
		`Monthly rent payment due on the 1st of each month`,
		`Security deposit of ${formatCurrency(
			leaseData?.unit?.deposit ?? leaseData?.property?.deposit ?? 0
		)} (equivalent to 2 months rent)`,
		"30-day notice required for lease termination",
		"Late payment fee of 500 ETB after 5 days grace period",
		"Tenant responsible for utilities (electricity, water, internet)",
		"No pets allowed without written permission",
		"Property maintenance requests to be submitted through the system",
		"Lease automatically renewable for another year with mutual agreement",
	];

	useEffect(() => {
		async function fetchLeaseAndOwner() {
			setLoading(true);
			setError(null);

			try {
				const leaseRes = await api.get<Lease[]>(`/owner/leases`);
				if (!leaseRes.data || leaseRes.data.length === 0) {
					setError("No lease found for this tenant.");
					setLeaseData(null);
					setOwnerData(null);
					setLoading(false);
					return;
				}

				const lease = leaseRes.data.find((l) => l.id === params.id);
				if (!lease) {
					setError("Lease not found.");
					setLeaseData(null);
					setOwnerData(null);
					setLoading(false);
					return;
				}

				setLeaseData(lease);
				const ownerId = lease.property.ownerId;

				if (!ownerId) {
					setError("Owner ID not found in lease data.");
					setOwnerData(null);
					setLoading(false);
					return;
				}

				const ownerRes = await api.get<Owner>(`/owners/${ownerId}`);
				setOwnerData(ownerRes.data);
				setError(null);
			} catch (err: any) {
				let message = "Failed to fetch data.";
				if (err instanceof Error) message = err.message;
				setError(message);
				setLeaseData(null);
				setOwnerData(null);
			} finally {
				setLoading(false);
			}
		}

		fetchLeaseAndOwner();
	}, [params.id]);

	useEffect(() => {
		const fetchPayments = async () => {
			if (!leaseData?.id) return;

			try {
				setLoading(true);
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No access token found");

				const response = await api.get<Payment[]>(
					`/owner/payments/lease/${leaseData.id}`,
					{
						headers: { Authorization: `Bearer ${token}` },
					}
				);

				setPayments(response.data || []);
				setError(null);
			} catch (err: any) {
				setError("Failed to fetch payments.");
				console.error(err);
				setPayments([]);
			} finally {
				setLoading(false);
			}
		};

		fetchPayments();
	}, [leaseData?.id]);

	const daysUntilExpiry =
		leaseData && leaseData.endDate
			? Math.ceil(
					(new Date(leaseData.endDate).getTime() - Date.now()) /
						(1000 * 60 * 60 * 24)
			  )
			: null;

	const getStatusColor = (status: string) => {
		switch (status) {
			case "paid":
				return "bg-emerald-100 text-emerald-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "overdue":
				return "bg-red-100 text-red-800";
			case "partial":
				return "bg-orange-100 text-orange-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusIcon = (status: string) => {
		switch (status) {
			case "paid":
				return CheckCircle;
			case "pending":
				return Clock;
			case "overdue":
				return AlertCircle;
			default:
				return Clock;
		}
	};

	const getMethodLabel = (method: string | null) => {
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
	};

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading lease details...</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error || !leaseData) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<FileText className="h-12 w-12 text-gray-600" />
					<p className="mt-4 text-sm text-red-600">
						{error || "No lease data available."}
					</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50 text-sm mb-2"
						>
							<Link href="/dashboard/owner/leases">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Leases
							</Link>
						</Button>
						<h1 className="text-lg font-semibold text-gray-900">
							Lease Agreement Details
						</h1>
						<p className="text-sm text-gray-600">
							Comprehensive lease information for {leaseData.tenant.firstname}{" "}
							{leaseData.tenant.lastname}
						</p>
						<p className="text-xs text-gray-500">
							Lease ID: {leaseData.id} • {leaseData.property.name} - Unit{" "}
							{leaseData.unit.unitNumber}
						</p>
					</div>
					<div className="flex space-x-2">
						<Button
							variant="outline"
							className="border-emerald-300 hover:bg-emerald-50 text-sm"
						>
							<Download className="h-4 w-4 mr-2" />
							Download PDF
						</Button>
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50 text-sm"
						>
							<Link href={`/dashboard/owner/leases/${params.id}/edit`}>
								<Edit className="h-4 w-4 mr-2" />
								Edit Lease
							</Link>
						</Button>
					</div>
				</div>

				{/* Lease Overview */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="flex items-center space-x-2 text-base">
							<FileText className="h-5 w-5 text-emerald-600" />
							<span>Lease Overview</span>
						</CardTitle>
						<CardDescription>Summary of the lease agreement</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">
									Lease Period
								</p>
								<p className="text-base font-semibold text-gray-900">
									{formatDate(leaseData.startDate)} -{" "}
									{formatDate(leaseData.endDate)}
								</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">
									Monthly Rent
								</p>
								<p className="text-base font-semibold text-gray-900 truncate max-w-[150px]">
									{formatCurrency(
										leaseData.unit?.monthlyRent ??
											leaseData.property?.monthlyRent ??
											0
									)}
								</p>
								<p className="text-xs text-gray-500">
									Due on the 1st of each month
								</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">
									Security Deposit
								</p>
								<p className="text-base font-semibold text-gray-900 truncate max-w-[150px]">
									{formatCurrency(
										leaseData.unit?.deposit ?? leaseData.property?.deposit ?? 0
									)}
								</p>
								<p className="text-xs text-gray-500">2 months rent</p>
							</div>
							<div className="space-y-2">
								<p className="text-sm font-medium text-gray-500">Status</p>
								<Badge className="bg-emerald-100 text-emerald-800 text-sm">
									{leaseData.unit?.status ??
										leaseData.property?.status ??
										"N/A"}
								</Badge>
								<p className="text-xs text-gray-500">
									{daysUntilExpiry} days remaining
								</p>
							</div>
						</div>
					</CardContent>
				</Card>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
					{/* Tenant Information */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<User className="h-5 w-5 text-blue-600" />
								<span>Tenant Information</span>
							</CardTitle>
							<CardDescription>
								Complete tenant details and contact information
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="space-y-4">
								<div className="flex items-center space-x-3 p-2 rounded-lg bg-blue-50 border border-blue-100">
									<Avatar className="h-12 w-12 ring-2 ring-blue-200">
										<AvatarImage src={leaseData.tenant.profileImage} />
										<AvatarFallback className="bg-blue-100 text-blue-800 font-semibold text-base">
											{(leaseData.tenant.firstname?.[0] ?? "") +
												(leaseData.tenant.lastname?.[0] ?? "")}
										</AvatarFallback>
									</Avatar>
									<div>
										<p className="font-semibold text-base text-gray-900">
											{leaseData.tenant.firstname} {leaseData.tenant.lastname}
										</p>
										<p className="text-sm text-blue-600 font-medium">
											Tenant since {formatDate(leaseData.startDate)}
										</p>
									</div>
								</div>
								<div className="space-y-2">
									<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
										<div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center">
											<Phone className="h-4 w-4 text-emerald-600" />
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{leaseData.tenant.phone}
											</p>
											<p className="text-xs text-gray-500">Primary Phone</p>
										</div>
									</div>
									<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
										<div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
											<Mail className="h-4 w-4 text-blue-600" />
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{leaseData.tenant.email}
											</p>
											<p className="text-xs text-gray-500">Email Address</p>
										</div>
									</div>
									<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
										<div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
											<Phone className="h-4 w-4 text-red-600" />
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{leaseData.tenant.emergencyContact}
											</p>
											<p className="text-xs text-gray-500">Emergency Contact</p>
										</div>
									</div>
									<div className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors">
										<div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
											<span className="text-blue-600 font-bold">💼</span>
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{leaseData.tenant.occupation}
											</p>
											<p className="text-xs text-gray-500">Occupation</p>
										</div>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>

					{/* Property Information */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<Building className="h-5 w-5 text-purple-600" />
								<span>Property Information</span>
							</CardTitle>
							<CardDescription>
								Details about the leased property
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="space-y-4">
								<div className="p-2 rounded-lg bg-purple-50 border border-purple-100">
									<h3 className="font-semibold text-base text-gray-900 mb-1">
										{leaseData.property.name}
									</h3>
									<p className="text-purple-600 font-medium text-sm">
										Unit {leaseData.unit.unitNumber}
									</p>
									<p className="text-sm text-gray-500 mt-1">
										{leaseData.property.address}
									</p>
								</div>
								<div className="grid grid-cols-3 gap-2">
									<div className="text-center p-2 rounded-lg bg-emerald-50 border border-emerald-100">
										<p className="text-base font-semibold text-emerald-600">
											{leaseData.unit?.bedrooms ??
												leaseData.property?.bedrooms ??
												"N/A"}
										</p>
										<p className="text-xs text-emerald-700">Bedrooms</p>
									</div>
									<div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-100">
										<p className="text-base font-semibold text-blue-600">
											{leaseData.unit?.bathrooms ??
												leaseData.property?.bathrooms ??
												"N/A"}
										</p>
										<p className="text-xs text-blue-700">Bathrooms</p>
									</div>
									<div className="text-center p-2 rounded-lg bg-gray-50 border border-gray-100">
										<p className="text-base font-semibold text-gray-600">
											{leaseData.property?.squareMeters ?? "N/A"} m²
										</p>
										<p className="text-xs text-gray-700">Total Area</p>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Payment History */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="flex items-center space-x-2 text-base">
							<DollarSign className="h-5 w-5 text-emerald-600" />
							<span>Payment History</span>
						</CardTitle>
						<CardDescription>
							Complete payment record for this lease
						</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Payment ID</TableHead>
									<TableHead>Property & Unit</TableHead>
									<TableHead>Payment Month</TableHead>
									<TableHead>Total Amount</TableHead>
									<TableHead>Payment Paid Date</TableHead>
									<TableHead>Payment Method</TableHead>
									<TableHead>Payment Status</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{Array.isArray(payments) && payments.length > 0 ? (
									payments.map((payment, index) => {
										const StatusIcon = getStatusIcon(payment.status);
										return (
											<TableRow key={index} className="hover:bg-gray-50">
												<TableCell>
													<span className="font-mono text-sm font-medium">
														PAY-{payment.id}
													</span>
												</TableCell>
												<TableCell>
													<div className="text-sm space-y-1">
														<p>
															<span className="font-semibold text-gray-700">
																Property:
															</span>{" "}
															<span className="text-gray-900 font-medium">
																{leaseData?.property?.name ?? "N/A"}
															</span>
														</p>
														<p>
															<span className="font-semibold text-gray-700">
																Unit:
															</span>{" "}
															<span className="text-sm text-gray-500">
																{leaseData?.unit?.unitNumber ?? "Standalone"}
															</span>
														</p>
													</div>
												</TableCell>
												<TableCell>
													<span className="text-sm font-medium">
														{payment.month
															? new Date(payment.month).toLocaleString(
																	"en-US",
																	{
																		month: "long",
																		year: "numeric",
																	}
															  )
															: "N/A"}
													</span>
												</TableCell>
												<TableCell>
													<span className="text-sm font-semibold truncate max-w-[150px]">
														{formatCurrency(payment.amount)}
													</span>
												</TableCell>
												<TableCell>
													<span className="text-sm">
														{payment.paidDate
															? new Date(payment.paidDate).toLocaleDateString()
															: "N/A"}
													</span>
												</TableCell>
												<TableCell>
													<span className="text-sm">
														{getMethodLabel(payment.paymentMethod)}
													</span>
												</TableCell>
												<TableCell>
													<Badge className={getStatusColor(payment.status)}>
														<StatusIcon className="w-4 h-4 mr-1" />
														{payment.status}
													</Badge>
												</TableCell>
											</TableRow>
										);
									})
								) : (
									<TableRow>
										<TableCell
											colSpan={7}
											className="text-center py-4 text-gray-500"
										>
											No payments found.
										</TableCell>
									</TableRow>
								)}
							</TableBody>
						</Table>
					</CardContent>
				</Card>

				<div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
					{/* Lease Terms */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<FileText className="h-5 w-5 text-orange-600" />
								<span>Lease Terms & Conditions</span>
							</CardTitle>
							<CardDescription>
								Key terms and conditions of this lease
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="space-y-2">
								{leaseTerms.map((term, index) => (
									<div
										key={index}
										className="flex items-start space-x-2 p-2 rounded-lg bg-orange-50 border border-orange-100"
									>
										<div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
											<span className="text-xs font-semibold text-orange-600">
												{index + 1}
											</span>
										</div>
										<p className="text-sm text-gray-700 leading-relaxed">
											{term}
										</p>
									</div>
								))}
							</div>
						</CardContent>
					</Card>

					{/* Documents */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<FileText className="h-5 w-5 text-purple-600" />
								<span>Lease Documents</span>
							</CardTitle>
							<CardDescription>
								All documents related to this lease
							</CardDescription>
						</CardHeader>
						<CardContent className="p-3">
							<div className="space-y-2">
								{leaseData.documents?.length ? (
									leaseData.documents.map((doc, index) => (
										<div
											key={index}
											className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100"
										>
											<div className="flex items-center space-x-2">
												<div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
													<FileText className="h-4 w-4 text-purple-600" />
												</div>
												<div>
													<p className="text-sm font-medium text-gray-900 truncate max-w-[200px]">
														{doc.name}
													</p>
													<p className="text-xs text-gray-500">
														{doc.type} • {doc.size} •{" "}
														{new Date(doc.date).toLocaleDateString()}
													</p>
												</div>
											</div>
											<Button
												variant="ghost"
												size="sm"
												className="text-purple-600 hover:text-purple-700"
											>
												<Download className="h-4 w-4" />
											</Button>
										</div>
									))
								) : (
									<p className="text-sm text-gray-500">
										No documents available.
									</p>
								)}
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Important Dates */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="flex items-center space-x-2 text-base">
							<Calendar className="h-5 w-5 text-red-600" />
							<span>Important Dates & Deadlines</span>
						</CardTitle>
						<CardDescription>
							Key dates and deadlines for this lease
						</CardDescription>
					</CardHeader>
					<CardContent className="p-3">
						<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
							<div className="text-center p-3 rounded-lg bg-emerald-50 border border-emerald-100">
								<div className="w-12 h-12 rounded-full bg-emerald-100 flex items-center justify-center mx-auto mb-2">
									<Calendar className="h-6 w-6 text-emerald-600" />
								</div>
								<h3 className="font-semibold text-sm text-gray-900 mb-1">
									Lease Start
								</h3>
								<p className="text-base font-semibold text-emerald-600">
									{formatDate(leaseData.startDate)}
								</p>
								<p className="text-xs text-gray-500">Agreement began</p>
							</div>
							<div className="text-center p-3 rounded-lg bg-yellow-50 border border-yellow-100">
								<div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-2">
									<Calendar className="h-6 w-6 text-yellow-600" />
								</div>
								<h3 className="font-semibold text-sm text-gray-900 mb-1">
									Lease End
								</h3>
								<p className="text-base font-semibold text-yellow-600">
									{formatDate(leaseData.endDate)}
								</p>
								<p className="text-xs text-gray-500">
									{daysUntilExpiry} days remaining
								</p>
							</div>
							<div className="text-center p-3 rounded-lg bg-purple-50 border border-purple-100">
								<div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-2">
									<FileText className="h-6 w-6 text-purple-600" />
								</div>
								<h3 className="font-semibold text-sm text-gray-900 mb-1">
									Notice Period
								</h3>
								<p className="text-base font-semibold text-purple-600">
									{leaseData?.endDate
										? Math.max(
												0,
												Math.ceil(
													(new Date(leaseData.endDate).getTime() - Date.now()) /
														(1000 * 60 * 60 * 24)
												) - 30
										  )
										: "N/A"}{" "}
									days
								</p>
								<p className="text-xs text-gray-500">
									Required for termination
								</p>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>
		</DashboardLayout>
	);
}
