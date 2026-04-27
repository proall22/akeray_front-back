"use client";

import { useState, useEffect } from "react";
import {
	FileText,
	ArrowLeft,
	Save,
	Calendar,
	DollarSign,
	Building,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
	Card,
	CardContent,
	CardHeader,
	CardTitle,
	CardDescription,
} from "@/components/ui/card";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Calendar as CalendarComponent } from "@/components/ui/calendar";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { Wrench } from "lucide-react";
import api from "@/lib/api";

type Lease = {
	id: string;
	startDate: string;
	endDate: string;
	rentAmount: string;
	status: string;
	noticePeriod: string;
	tenant: {
		firstname: string;
		lastname: string;
		avatar: string;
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

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function LeaseRenewalPage() {
	const router = useRouter();
	const { toast } = useToast();
	const [isLoading, setIsLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [leaseData, setLeaseData] = useState<Lease | null>(null);
	const [newStartDate, setNewStartDate] = useState<Date | undefined>(undefined);
	const [newEndDate, setNewEndDate] = useState<Date | undefined>(undefined);
	const [loading, setLoading] = useState(true);

	const [formData, setFormData] = useState({
		renewalDuration: "12",
		proposedRent: "",
		proposedDeposit: "",
		renewalReason: "",
		specialRequests: "",
		agreeToTerms: false,
		agreeToInspection: false,
	});

	const proposedRent = parseFloat(formData.proposedRent || "0");
	const currentRent = parseFloat(leaseData?.rentAmount || "0");

	useEffect(() => {
		async function fetchLease() {
			setLoading(true);
			setError(null);

			try {
				const leaseRes = await api.get<Lease[]>("/tenant/leases");
				if (!leaseRes.data || leaseRes.data.length === 0) {
					setError("No lease found for this tenant.");
					setLeaseData(null);
					setLoading(false);
					return;
				}

				const lease = leaseRes.data[0];
				setLeaseData(lease);
				setFormData((prev) => ({
					...prev,
					proposedRent: lease?.unit?.monthlyRent.toString() ?? "",
					proposedDeposit: lease?.unit?.deposit.toString() ?? "",
				}));

				const currentEndDate = new Date(lease.endDate);
				currentEndDate.setDate(currentEndDate.getDate() + 1);
				setNewStartDate(currentEndDate);
				setNewEndDate(
					calculateNewEndDate(currentEndDate, formData.renewalDuration)
				);

				setLoading(false);
			} catch (e) {
				setError("Failed to load lease data.");
				setLoading(false);
			}
		}

		fetchLease();
	}, []);

	const calculateNewEndDate = (startDate: Date, duration: string) => {
		const months = parseInt(duration, 10);
		const endDate = new Date(startDate);
		endDate.setMonth(endDate.getMonth() + months);
		return endDate;
	};

	const handleStartDateChange = (date: Date | undefined) => {
		if (date) {
			setNewStartDate(date);
			setNewEndDate(calculateNewEndDate(date, formData.renewalDuration));
		} else {
			setNewStartDate(undefined);
			setNewEndDate(undefined);
		}
	};

	const handleDurationChange = (duration: string) => {
		setFormData((prev) => ({ ...prev, renewalDuration: duration }));
		if (newStartDate) {
			setNewEndDate(calculateNewEndDate(newStartDate, duration));
		}
	};

	const handleInputChange = (
		e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
	) => {
		const target = e.target as HTMLInputElement;
		const { name, value, type } = e.target;
		const checked = target.checked;

		setFormData((prev) => ({
			...prev,
			[name]: type === "checkbox" ? checked : value,
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError(null);

		if (
			!formData.renewalDuration ||
			!formData.proposedRent ||
			!newStartDate ||
			!newEndDate
		) {
			setError("Please fill in all required fields.");
			setIsLoading(false);
			return;
		}

		if (!formData.agreeToTerms || !formData.agreeToInspection) {
			setError("Please agree to all terms and conditions.");
			setIsLoading(false);
			return;
		}

		try {
			await api.put(`/leases/${leaseData?.id}/renew`, {
				newStartDate: newStartDate.toISOString(),
				newEndDate: newEndDate.toISOString(),
				proposedRent: parseFloat(formData.proposedRent),
				proposedDeposit: parseFloat(formData.proposedDeposit),
				renewalReason: formData.renewalReason,
				specialRequests: formData.specialRequests,
			});

			toast({
				title: "Renewal Request Submitted!",
				description:
					"Your lease renewal request has been submitted successfully.",
			});

			router.push("/dashboard/tenant/lease");
		} catch {
			setError("Failed to submit renewal request.");
			setIsLoading(false);
		}
	};

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Wrench className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading lease data...</p>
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
								Lease Renewal Request
							</h1>
							<p className="text-sm text-gray-600">
								Request to renew your lease for {leaseData?.property.name}
								{leaseData?.unit ? ` - ${leaseData.unit.unitNumber}` : ""}
							</p>
							<p className="text-xs text-gray-500">
								Submit your renewal preferences and terms
							</p>
						</div>
						<Button
							variant="outline"
							asChild
							className="border-gray-200 hover:bg-gray-50 text-xs"
						>
							<Link href="/dashboard/tenant/lease">
								<ArrowLeft className="h-4 w-4 mr-1" />
								Back to Lease
							</Link>
						</Button>
					</div>
				</div>

				{/* Error State */}
				{error && (
					<Card className="border border-red-200 bg-red-50 p-3 text-center">
						<p className="text-sm font-semibold text-red-700">{error}</p>
						<p className="text-xs text-red-600">
							Please contact support or your property manager for assistance.
						</p>
					</Card>
				)}

				{/* Main Content */}
				{!error && leaseData && (
					<form onSubmit={handleSubmit}>
						<div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
							{/* Main Form */}
							<div className="xl:col-span-2 space-y-3">
								{/* Current Lease Information */}
								<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
									<CardHeader>
										<CardTitle className="flex items-center space-x-2 text-base font-medium text-gray-900">
											<Building className="h-5 w-5 text-emerald-600" />
											<span>Current Lease Information</span>
										</CardTitle>
										<CardDescription className="text-xs text-gray-600">
											Details of your current lease
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-3">
										<div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200">
											<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
												<div className="space-y-1">
													<p className="text-xs font-medium text-gray-700">
														Property
													</p>
													<p className="text-sm font-semibold text-gray-900 truncate max-w-[140px]">
														{leaseData?.property.name ?? "N/A"}
													</p>
													<p className="text-xs text-gray-600">
														{leaseData?.unit
															? leaseData.unit.unitNumber
															: "Entire Property"}
													</p>
												</div>
												<div className="space-y-1">
													<p className="text-xs font-medium text-gray-700">
														Current Rent
													</p>
													<p className="text-sm font-semibold text-emerald-600 truncate max-w-[140px]">
														{formatCurrency(
															parseFloat(leaseData?.rentAmount || "0")
														)}
													</p>
													<p className="text-xs text-gray-600">per month</p>
												</div>
												<div className="space-y-1">
													<p className="text-xs font-medium text-gray-700">
														Current End Date
													</p>
													<p className="text-sm font-semibold text-gray-900">
														{format(new Date(leaseData.endDate), "PPP")}
													</p>
													<p className="text-xs text-gray-600">expires soon</p>
												</div>
												<div className="space-y-1">
													<p className="text-xs font-medium text-gray-700">
														Security Deposit
													</p>
													<p className="text-sm font-semibold text-gray-900 truncate max-w-[140px]">
														{formatCurrency(leaseData?.unit?.deposit ?? 0)}
													</p>
													<p className="text-xs text-gray-600">
														current deposit
													</p>
												</div>
											</div>
										</div>
									</CardContent>
								</Card>

								{/* Renewal Terms */}
								<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
									<CardHeader>
										<CardTitle className="text-base font-medium text-gray-900">
											Renewal Terms
										</CardTitle>
										<CardDescription className="text-xs text-gray-600">
											Specify your renewal preferences
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-3">
										{error && (
											<Alert variant="destructive">
												<AlertDescription className="text-xs text-red-700">
													{error}
												</AlertDescription>
											</Alert>
										)}
										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div className="space-y-1">
												<Label
													htmlFor="renewalDuration"
													className="text-xs font-medium text-gray-700"
												>
													Renewal Duration *
												</Label>
												<Select
													value={formData.renewalDuration}
													onValueChange={handleDurationChange}
												>
													<SelectTrigger className="h-10 border-gray-200 focus:border-emerald-500 text-sm">
														<SelectValue />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="6">6 months</SelectItem>
														<SelectItem value="12">12 months</SelectItem>
														<SelectItem value="18">18 months</SelectItem>
														<SelectItem value="24">24 months</SelectItem>
														<SelectItem value="36">36 months</SelectItem>
													</SelectContent>
												</Select>
											</div>
											<div className="space-y-1">
												<Label
													htmlFor="proposedRent"
													className="text-xs font-medium text-gray-700"
												>
													Proposed Monthly Rent (ETB) *
												</Label>
												<div className="relative">
													<DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-600" />
													<Input
														id="proposedRent"
														type="number"
														placeholder="18000"
														className="pl-8 h-10 border-gray-200 focus:border-emerald-500 text-sm"
														value={formData.proposedRent}
														onChange={handleInputChange}
														name="proposedRent"
														required
													/>
												</div>
											</div>
											<div className="space-y-1">
												<Label className="text-xs font-medium text-gray-700">
													New Start Date *
												</Label>
												<Popover>
													<PopoverTrigger asChild>
														<Button
															variant="outline"
															className="h-10 border-gray-200 focus:border-emerald-500 justify-start text-left text-sm"
														>
															<Calendar className="h-4 w-4 mr-2 text-gray-600" />
															{newStartDate
																? format(newStartDate, "PPP")
																: "Select start date"}
														</Button>
													</PopoverTrigger>
													<PopoverContent className="w-auto p-0">
														<CalendarComponent
															mode="single"
															selected={newStartDate ?? undefined}
															onSelect={handleStartDateChange}
															initialFocus
														/>
													</PopoverContent>
												</Popover>
											</div>
											<div className="space-y-1">
												<Label className="text-xs font-medium text-gray-700">
													New End Date
												</Label>
												<div className="h-10 border border-gray-200 bg-gray-50 flex items-center px-2 rounded-md">
													<Calendar className="h-4 w-4 mr-2 text-gray-600" />
													<span className="text-sm text-gray-600">
														{newEndDate
															? format(newEndDate, "PPP")
															: "Auto-calculated"}
													</span>
												</div>
											</div>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="proposedDeposit"
												className="text-xs font-medium text-gray-700"
											>
												Proposed Security Deposit (ETB)
											</Label>
											<div className="relative">
												<DollarSign className="absolute left-2 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-600" />
												<Input
													id="proposedDeposit"
													type="number"
													placeholder="36000"
													className="pl-8 h-10 border-gray-200 focus:border-emerald-500 text-sm"
													value={formData.proposedDeposit}
													onChange={handleInputChange}
													name="proposedDeposit"
												/>
											</div>
											<p className="text-xs text-gray-600">
												Leave blank to keep current deposit amount
											</p>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="renewalReason"
												className="text-xs font-medium text-gray-700"
											>
												Reason for Renewal
											</Label>
											<Textarea
												id="renewalReason"
												placeholder="Why would you like to renew your lease? (e.g., satisfied with property, convenient location)"
												className="min-h-[80px] border-gray-200 focus:border-emerald-500 text-sm"
												value={formData.renewalReason}
												onChange={handleInputChange}
												name="renewalReason"
											/>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="specialRequests"
												className="text-xs font-medium text-gray-700"
											>
												Special Requests or Changes
											</Label>
											<Textarea
												id="specialRequests"
												placeholder="Any special requests, modifications, or changes you'd like for the new lease term..."
												className="min-h-[80px] border-gray-200 focus:border-emerald-500 text-sm"
												value={formData.specialRequests}
												onChange={handleInputChange}
												name="specialRequests"
											/>
										</div>
									</CardContent>
								</Card>

								{/* Terms and Agreements */}
								<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
									<CardHeader>
										<CardTitle className="text-base font-medium text-gray-900">
											Terms and Agreements
										</CardTitle>
										<CardDescription className="text-xs text-gray-600">
											Please read and agree to the renewal terms
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-3">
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
												className="text-xs text-gray-700 cursor-pointer leading-relaxed"
											>
												I agree to the lease renewal terms and understand that
												this is a request subject to landlord approval. I
												acknowledge that the proposed terms may be subject to
												negotiation and final approval by the property owner.
											</Label>
										</div>
										<div className="flex items-start space-x-2">
											<Checkbox
												id="agreeToInspection"
												checked={formData.agreeToInspection}
												onCheckedChange={(checked) =>
													setFormData({
														...formData,
														agreeToInspection: checked as boolean,
													})
												}
												className="mt-0.5"
											/>
											<Label
												htmlFor="agreeToInspection"
												className="text-xs text-gray-700 cursor-pointer leading-relaxed"
											>
												I agree to allow property inspection before lease
												renewal and understand that any damages beyond normal
												wear and tear may affect the renewal terms or require
												repair before renewal approval.
											</Label>
										</div>
									</CardContent>
								</Card>
							</div>

							{/* Sidebar: Renewal Summary */}
							<div className="xl:col-span-1 space-y-3">
								<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full sticky top-4">
									<CardHeader>
										<CardTitle className="text-base font-medium text-gray-900">
											Renewal Summary
										</CardTitle>
										<CardDescription className="text-xs text-gray-600">
											Review your renewal request
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-3">
										<div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
											<h4 className="text-sm font-medium text-gray-900 mb-2">
												Property Details
											</h4>
											<div className="space-y-1 text-xs">
												<div className="flex justify-between">
													<span className="text-gray-700">Property:</span>
													<span className="text-gray-900 font-medium truncate max-w-[140px]">
														{leaseData?.property.name ?? "N/A"}
													</span>
												</div>
												{leaseData?.unit && (
													<div className="flex justify-between">
														<span className="text-gray-700">Unit:</span>
														<span className="text-gray-900 font-medium truncate max-w-[140px]">
															{leaseData.unit.unitNumber}
														</span>
													</div>
												)}
												<div className="flex justify-between">
													<span className="text-gray-700">Current End:</span>
													<span className="text-gray-900 font-medium">
														{format(new Date(leaseData.endDate), "PPP")}
													</span>
												</div>
											</div>
										</div>
										<div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200">
											<h4 className="text-sm font-medium text-gray-900 mb-2">
												Proposed Terms
											</h4>
											<div className="space-y-1 text-xs">
												<div className="flex justify-between">
													<span className="text-gray-700">Duration:</span>
													<span className="text-gray-900 font-medium">
														{formData.renewalDuration} months
													</span>
												</div>
												<div className="flex justify-between">
													<span className="text-gray-700">Monthly Rent:</span>
													<span className="text-gray-900 font-medium truncate max-w-[140px]">
														{formatCurrency(
															parseFloat(formData.proposedRent || "0")
														)}
													</span>
												</div>
												{newStartDate && (
													<div className="flex justify-between">
														<span className="text-gray-700">New Start:</span>
														<span className="text-gray-900 font-medium">
															{format(newStartDate, "PPP")}
														</span>
													</div>
												)}
												{newEndDate && (
													<div className="flex justify-between">
														<span className="text-gray-700">New End:</span>
														<span className="text-gray-900 font-medium">
															{format(newEndDate, "PPP")}
														</span>
													</div>
												)}
											</div>
										</div>
										<div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
											<h4 className="text-sm font-medium text-gray-900 mb-2">
												Rent Comparison
											</h4>
											<div className="space-y-1 text-xs">
												<div className="flex justify-between">
													<span className="text-gray-700">Current:</span>
													<span className="text-gray-900 truncate max-w-[140px]">
														{formatCurrency(currentRent)}
													</span>
												</div>
												<div className="flex justify-between">
													<span className="text-gray-700">Proposed:</span>
													<span className="text-gray-900 truncate max-w-[140px]">
														{formatCurrency(
															parseFloat(formData.proposedRent || "0")
														)}
													</span>
												</div>
												<div className="flex justify-between border-t border-purple-200 pt-1">
													<span className="text-gray-700 font-medium">
														Difference:
													</span>
													<span
														className={`font-medium truncate max-w-[140px] ${
															proposedRent > currentRent
																? "text-red-600"
																: proposedRent < currentRent
																? "text-emerald-600"
																: "text-gray-900"
														}`}
													>
														{proposedRent === currentRent
															? "No change"
															: `${
																	proposedRent > currentRent ? "+" : ""
															  }${formatCurrency(proposedRent - currentRent)}`}
													</span>
												</div>
											</div>
										</div>
										<div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
											<h4 className="text-sm font-medium text-gray-900 mb-2">
												Next Steps
											</h4>
											<div className="text-xs text-gray-700 space-y-1">
												<p>• Request submitted to landlord</p>
												<p>• Review and negotiation period</p>
												<p>• Property inspection (if required)</p>
												<p>• New lease agreement signing</p>
											</div>
										</div>
									</CardContent>
								</Card>
							</div>
						</div>

						{/* Submit Button */}
						<div className="flex justify-end space-x-2 mt-3">
							<Button
								type="button"
								variant="outline"
								asChild
								className="h-10 border-gray-200 hover:bg-gray-50 text-xs"
							>
								<Link href="/dashboard/tenant/lease">Cancel</Link>
							</Button>
							<Button
								type="submit"
								className="h-10 bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
								disabled={isLoading}
							>
								{isLoading ? (
									<div className="flex items-center space-x-2">
										<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
										<span>Submitting...</span>
									</div>
								) : (
									<div className="flex items-center space-x-2">
										<Save className="h-4 w-4" />
										<span>Submit Renewal Request</span>
									</div>
								)}
							</Button>
						</div>
					</form>
				)}
			</div>
		</DashboardLayout>
	);
}
