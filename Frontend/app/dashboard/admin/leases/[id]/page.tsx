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
import { Separator } from "@/components/ui/separator";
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
import React from "react";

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
		profileImage: string;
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
		status: "occupied" | "vacant";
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

export default function LeaseDetailsPage() {
	const [payments, setPayments] = useState<Payment[]>([]);
	const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [ownerData, setOwnerData] = useState<Owner | null>(null);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const params = useParams();

	const leaseTerms = [
		"Monthly rent payment due on the 1st of each month",
		`Security deposit of ${leaseData?.unit.deposit.toLocaleString()} ETB (equivalent to 2 months rent)`,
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
				const leaseRes = await api.get<Lease[]>("/admin/leases");

				if (!leaseRes.data || leaseRes.data.length === 0) {
					setError("No lease found for this tenant.");
					setLeaseData(null);
					setOwnerData(null);
					setLoading(false);
					return;
				}

				const lease = leaseRes.data[0];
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
			} catch (err: unknown) {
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
	}, []);

	useEffect(() => {
		const fetchPayments = async () => {
			if (!leaseData?.id) return;

			try {
				setLoading(true);
				const token = localStorage.getItem("accessToken");
				if (!token) throw new Error("No access token found");

				const response = await api.get<Payment[]>(
					`/admin/payments/lease/${leaseData.id}`,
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

	function formatDate(dateString?: string) {
		if (!dateString) return "N/A";
		const date = new Date(dateString);
		const day = String(date.getDate()).padStart(2, "0");
		const month = String(date.getMonth() + 1).padStart(2, "0");
		const year = date.getFullYear();
		return `${day}-${month}-${year}`;
	}

	const getStatusColor = (status: string) => {
		switch (status) {
			case "paid":
				return "bg-green-100 text-green-800";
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

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div>
						<Button asChild className="border-gray-300 hover:bg-gray-50">
							<Link href="/dashboard/admin/leases">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Leases
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							Lease Agreement Details
						</h1>
						<p className="text-sm text-gray-600">
							Comprehensive lease information for {leaseData?.tenant?.firstname}{" "}
							{leaseData?.tenant?.lastname}
						</p>
						<p className="text-xs text-gray-500">
							Lease ID: {leaseData?.id}, Property: {leaseData?.property.name}{" "}
							(ID: {leaseData?.property.id}), Unit:{" "}
							{leaseData?.unit?.unitNumber} (ID: {leaseData?.unit?.id})
						</p>
					</div>
					<div className="flex space-x-2">
						<Button
							variant="outline"
							className="border-gray-300 hover:bg-gray-50"
						>
							<Download className="h-4 w-4 mr-2" />
							Download PDF
						</Button>
						<Button asChild className="border-gray-300 hover:bg-gray-50">
							<Link href={`/dashboard/admin/leases/${params.id}`}>
								<Edit className="h-4 w-4 mr-2" />
								Edit Lease
							</Link>
						</Button>
					</div>
				</div>

				{/* Lease Overview */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base font-semibold flex items-center space-x-2">
							<FileText className="h-5 w-5 text-green-600" />
							<span>Lease Overview</span>
						</CardTitle>
					</CardHeader>
					<CardContent className="space-y-4">
						<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
							<div className="space-y-1">
								<p className="text-sm font-medium text-gray-600">
									Lease Period
								</p>
								<p className="text-sm font-semibold text-gray-900">
									{formatDate(leaseData?.startDate)} -{" "}
									{formatDate(leaseData?.endDate)}
								</p>
							</div>
							<div className="space-y-1">
								<p className="text-sm font-medium text-gray-600">
									Monthly Rent
								</p>
								<p className="text-sm font-semibold text-green-600">
									{leaseData?.unit.monthlyRent.toLocaleString()} ETB
								</p>
								{leaseData && leaseData.endDate && (
									<>
										<p className="text-xs text-gray-500">
											Due on 1st of each month
										</p>
										<p className="text-xs text-gray-500">
											Lease expires in {daysUntilExpiry} day
											{daysUntilExpiry === 1 ? "" : "s"}
										</p>
									</>
								)}
							</div>
							<div className="space-y-1">
								<p className="text-sm font-medium text-gray-600">
									Security Deposit
								</p>
								<p className="text-sm font-semibold text-gray-900">
									{leaseData?.unit.deposit.toLocaleString()} ETB
								</p>
								<p className="text-xs text-gray-500">2 months rent</p>
							</div>
							<div className="space-y-1">
								<p className="text-sm font-medium text-gray-600">Status</p>
								<Badge className="text-sm font-medium bg-gray-100 text-gray-800">
									{leaseData?.unit.status}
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
							<CardTitle className="text-base font-semibold flex items-center space-x-2">
								<User className="h-5 w-5 text-blue-600" />
								<span>Tenant Information</span>
							</CardTitle>
							<CardDescription className="text-sm text-gray-600">
								Complete tenant details and contact information
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow">
									<Avatar className="h-12 w-12 border">
										<AvatarImage src={leaseData?.tenant.profileImage} />
										<AvatarFallback className="bg-blue-100 text-blue-800 font-medium">
											{leaseData?.tenant.firstname
												.split(" ")
												.map((n) => n[0])
												.join("")}
										</AvatarFallback>
									</Avatar>
									<div>
										<p className="text-sm font-medium text-gray-900">
											{leaseData?.tenant?.firstname}{" "}
											{leaseData?.tenant?.lastname}
										</p>
										<p className="text-xs text-gray-600">
											Occupation - {leaseData?.tenant.occupation}
										</p>
										<p className="text-xs text-blue-600">
											Tenant since{" "}
											{leaseData?.endDate
												? new Date(leaseData.endDate).toLocaleDateString(
														"en-GB"
												  )
												: "N/A"}
										</p>
									</div>
								</div>
								<div className="space-y-2">
									<div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow">
										<div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
											<Phone className="h-4 w-4 text-green-600" />
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{leaseData?.tenant.phone}
											</p>
											<p className="text-xs text-gray-500">Primary Phone</p>
										</div>
									</div>
									<div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow">
										<div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
											<Mail className="h-4 w-4 text-blue-600" />
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{leaseData?.tenant.email}
											</p>
											<p className="text-xs text-gray-500">Email Address</p>
										</div>
									</div>
									<div className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow">
										<div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
											<Phone className="h-4 w-4 text-red-600" />
										</div>
										<div>
											<p className="text-sm font-medium text-gray-900">
												{leaseData?.tenant.emergencyContact}
											</p>
											<p className="text-xs text-gray-500">Emergency Contact</p>
										</div>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>

					{/* Property Information */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="text-base font-semibold flex items-center space-x-2">
								<Building className="h-5 w-5 text-purple-600" />
								<span>Property Information</span>
							</CardTitle>
							<CardDescription className="text-sm text-gray-600">
								Details about the leased property
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<div className="p-3 border border-gray-200 rounded-lg bg-white">
									<h3 className="font-semibold text-base text-gray-900">
										{leaseData?.property?.name}
										<span className="ml-2 text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
											Property ID: {leaseData?.property?.id}
										</span>
									</h3>
									{leaseData?.unit?.unitNumber && (
										<p className="text-sm text-purple-600 mt-1">
											Unit: {leaseData?.unit?.unitNumber}
											<span className="ml-2 text-xs text-purple-500 bg-purple-100 px-2 py-1 rounded">
												Unit ID: {leaseData?.unit?.id}
											</span>
										</p>
									)}
									<p className="text-sm text-gray-600 mt-1 truncate max-w-[150px] sm:max-w-[200px]">
										{leaseData?.property.address}
									</p>
								</div>
								<div className="grid grid-cols-2 gap-2">
									<div className="text-center p-2 border border-green-200 rounded-lg bg-green-50 hover:shadow-md transition-shadow">
										<p className="text-sm font-semibold text-green-600">
											{leaseData?.unit.bedrooms ?? "N/A"}
										</p>
										<p className="text-xs text-green-700">Bedrooms</p>
									</div>
									<div className="text-center p-2 border border-blue-200 rounded-lg bg-blue-50 hover:shadow-md transition-shadow">
										<p className="text-sm font-semibold text-blue-600">
											{leaseData?.unit?.bathrooms ?? "N/A"}
										</p>
										<p className="text-xs text-blue-700">Bathrooms</p>
									</div>
								</div>
								<div className="text-center p-2 border border-gray-200 rounded-lg bg-gray-50 hover:shadow-md transition-shadow">
									<p className="text-sm font-semibold text-gray-600">
										{leaseData?.property?.squareMeters ?? "N/A"} m²
									</p>
									<p className="text-xs text-gray-700">Total Area</p>
								</div>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Payment History */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base font-semibold flex items-center space-x-2">
							<DollarSign className="h-5 w-5 text-green-600" />
							<span>Payment History</span>
						</CardTitle>
						<CardDescription className="text-sm text-gray-600">
							Complete payment record for this lease
						</CardDescription>
					</CardHeader>
					<CardContent>
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead className="text-sm font-medium text-gray-700">
										Payment ID
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Property & Unit
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Payment Month
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Total Amount
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Payment Paid Date
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Payment Method
									</TableHead>
									<TableHead className="text-sm font-medium text-gray-700">
										Payment Status
									</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{Array.isArray(payments) && payments.length > 0 ? (
									payments.map((payment) => (
										<TableRow key={payment.id} className="hover:bg-gray-50">
											<TableCell className="text-sm text-gray-900">
												<span className="font-mono">PAY-{payment.id}</span>
											</TableCell>
											<TableCell className="text-sm">
												<div className="space-y-1">
													<p>
														<span className="font-semibold text-gray-700">
															Property:
														</span>{" "}
														<span className="text-gray-900 font-medium truncate max-w-[100px] sm:max-w-[150px]">
															{leaseData?.property?.name ?? "N/A"}
														</span>{" "}
														<span className="text-xs text-gray-500">
															(ID: {leaseData?.property?.id ?? "N/A"})
														</span>
													</p>
													<p>
														<span className="font-semibold text-gray-700">
															Unit:
														</span>{" "}
														<span className="text-xs text-gray-500 truncate max-w-[100px] sm:max-w-[150px]">
															ID: {leaseData?.unit?.id ?? "N/A"}
														</span>
													</p>
												</div>
											</TableCell>
											<TableCell className="text-sm text-gray-600">
												{leaseData?.startDate
													? new Date(leaseData.startDate).toLocaleString(
															"en-US",
															{ month: "long", year: "numeric" }
													  )
													: "N/A"}
											</TableCell>
											<TableCell className="text-sm text-green-600">
												<span className="font-semibold truncate max-w-[100px] sm:max-w-[150px]">
													{payment.amount.toLocaleString()} ETB
												</span>
											</TableCell>
											<TableCell className="text-sm text-gray-600">
												{payment.paidDate
													? new Date(payment.paidDate).toLocaleDateString()
													: "N/A"}
											</TableCell>
											<TableCell className="text-sm text-gray-600">
												{payment.paymentMethod || "N/A"}
											</TableCell>
											<TableCell className="text-sm">
												<div className="flex items-center gap-2 px-2 py-1 rounded-md font-medium">
													{getStatusIcon(payment.status) &&
														React.createElement(getStatusIcon(payment.status), {
															className: "h-4 w-4",
														})}
													<span className={getStatusColor(payment.status)}>
														{payment.status}
													</span>
												</div>
											</TableCell>
										</TableRow>
									))
								) : (
									<TableRow>
										<TableCell
											colSpan={7}
											className="text-center text-sm text-gray-500"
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
							<CardTitle className="text-base font-semibold flex items-center space-x-2">
								<FileText className="h-5 w-5 text-orange-600" />
								<span>Lease Terms & Conditions</span>
							</CardTitle>
							<CardDescription className="text-sm text-gray-600">
								Key terms and conditions of this lease
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-2">
								{leaseTerms.map((term, index) => (
									<div
										key={index}
										className="flex items-start space-x-2 p-2 border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow"
									>
										<span className="w-5 h-5 text-xs font-medium text-gray-600">
											{index + 1}
										</span>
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
							<CardTitle className="text-base font-semibold flex items-center space-x-2">
								<FileText className="h-5 w-5 text-purple-600" />
								<span>Lease Documents</span>
							</CardTitle>
							<CardDescription className="text-sm text-gray-600">
								All documents related to this lease
							</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-2">
								{leaseData?.documents?.map((doc, index) => (
									<div
										key={index}
										className="flex items-center justify-between p-2 border border-gray-200 rounded-lg bg-white hover:shadow-md transition-shadow"
									>
										<div className="flex items-center space-x-2">
											<div className="w-8 h-8 rounded-full bg-purple-100 flex items-center justify-center">
												<FileText className="h-4 w-4 text-purple-600" />
											</div>
											<div>
												<p className="text-sm font-medium text-gray-900">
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
								))}
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Important Dates */}
				<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
					<CardHeader>
						<CardTitle className="text-base font-semibold flex items-center space-x-2">
							<Calendar className="h-5 w-5 text-red-600" />
							<span>Important Dates & Deadlines</span>
						</CardTitle>
						<CardDescription className="text-sm text-gray-600">
							Key dates and deadlines for this lease
						</CardDescription>
					</CardHeader>
					<CardContent>
						<div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
							<div className="text-center p-3 border border-green-200 rounded-lg bg-green-50 hover:shadow-md transition-shadow">
								<div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-2">
									<Calendar className="h-5 w-5 text-green-600" />
								</div>
								<h3 className="font-semibold text-sm text-gray-900">
									Lease Start
								</h3>
								<p className="text-sm font-medium text-green-600">
									{formatDate(leaseData?.startDate)}
								</p>
								<p className="text-xs text-gray-500">Agreement began</p>
							</div>
							<div className="text-center p-3 border border-yellow-200 rounded-lg bg-yellow-50 hover:shadow-md transition-shadow">
								<div className="w-10 h-10 rounded-full bg-yellow-100 flex items-center justify-center mx-auto mb-2">
									<Calendar className="h-5 w-5 text-yellow-600" />
								</div>
								<h3 className="font-semibold text-sm text-gray-900">
									Lease End
								</h3>
								<p className="text-sm font-medium text-yellow-600">
									{formatDate(leaseData?.endDate)}
								</p>
								<p className="text-xs text-gray-500">
									{daysUntilExpiry} days remaining
								</p>
							</div>
							<div className="text-center p-3 border border-purple-200 rounded-lg bg-purple-50 hover:shadow-md transition-shadow">
								<div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center mx-auto mb-2">
									<FileText className="h-5 w-5 text-purple-600" />
								</div>
								<h3 className="font-semibold text-sm text-gray-900">
									Notice Period
								</h3>
								<p className="text-sm font-medium text-purple-600">
									{leaseData?.endDate
										? Math.max(
												0,
												Math.ceil(
													(new Date(leaseData.endDate).getTime() - Date.now()) /
														(1000 * 60 * 60 * 24)
												) - 10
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
