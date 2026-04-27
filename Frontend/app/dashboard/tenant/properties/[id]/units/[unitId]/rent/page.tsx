"use client";

import { useState, useEffect } from "react";
import {
	Building,
	ArrowLeft,
	Save,
	User,
	Phone,
	Mail,
	Calendar,
	DollarSign,
	FileText,
	CreditCard,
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
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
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
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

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
	availableFrom: string;
}

interface Tenant {
	firstname: string;
	lastname: string;
	phone?: string;
	email: string;
	occupation?: string;
	emergencyContactName?: string;
	emergencyContactPhone?: string;
	emergencyContactRelation?: string;
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function RentRequestPage() {
	const params = useParams();
	const tenantId = params.tenantId;
	const router = useRouter();
	const { toast } = useToast();
	const [isLoading, setIsLoading] = useState(false);
	const [loadingData, setLoadingData] = useState(true);
	const [error, setError] = useState("");
	const [property, setProperty] = useState<Property | null>(null);
	const [unit, setUnit] = useState<Unit | null>(null);
	const [moveInDate, setMoveInDate] = useState<Date | undefined>(undefined);
	const [formData, setFormData] = useState({
		fullName: "",
		phone: "",
		email: "",
		occupation: "",
		monthlyIncome: "",
		leaseDuration: "12",
		preferredMoveInDate: "",
		numberOfOccupants: "1",
		hasChildren: false,
		hasPets: false,
		emergencyContactName: "",
		emergencyContactPhone: "",
		emergencyContactRelation: "",
		previousLandlordName: "",
		previousLandlordPhone: "",
		employerName: "",
		employerPhone: "",
		additionalRequests: "",
		agreeToTerms: false,
		agreeToBackgroundCheck: false,
		leaseType: "online",
		leaseStartDate: "",
		leaseEndDate: "",
		rentAmount: "",
		paymentMethod: "",
		digitalSignature: "",
	});

	useEffect(() => {
		async function fetchData() {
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
				const [propertyRes, unitRes, tenantRes] = await Promise.all([
					api.get<Property>(`/tenant/properties/${params.id}`, config),
					api.get<Unit>(
						`/properties/${params.id}/units/${params.unitId}`,
						config
					),
					api.get<Tenant>(`/tenant/me`, config),
				]);

				setProperty(propertyRes.data);
				setUnit(unitRes.data);
				const start = new Date(unitRes.data.availableFrom);
				if (isNaN(start.getTime())) {
					setError("Invalid availableFrom date.");
					setFormData((f) => ({
						...f,
						rentAmount: unitRes.data.monthlyRent.toString(),
						leaseStartDate: "",
						leaseEndDate: "",
						fullName:
							`${tenantRes.data.firstname} ${tenantRes.data.lastname}`.trim(),
						phone: tenantRes.data.phone || "",
						email: tenantRes.data.email,
						occupation: tenantRes.data.occupation || "",
						emergencyContactName: tenantRes.data.emergencyContactName || "",
						emergencyContactPhone: tenantRes.data.emergencyContactPhone || "",
						emergencyContactRelation:
							tenantRes.data.emergencyContactRelation || "",
					}));
				} else {
					const end = new Date(start);
					end.setMonth(end.getMonth() + parseInt(formData.leaseDuration, 10));
					setFormData((f) => ({
						...f,
						rentAmount: unitRes.data.monthlyRent.toString(),
						leaseStartDate: unitRes.data.availableFrom,
						leaseEndDate: format(end, "yyyy-MM-dd"),
						fullName:
							`${tenantRes.data.firstname} ${tenantRes.data.lastname}`.trim(),
						phone: tenantRes.data.phone || "",
						email: tenantRes.data.email,
						occupation: tenantRes.data.occupation || "",
						emergencyContactName: tenantRes.data.emergencyContactName || "",
						emergencyContactPhone: tenantRes.data.emergencyContactPhone || "",
						emergencyContactRelation:
							tenantRes.data.emergencyContactRelation || "",
					}));
				}
			} catch (err: any) {
				setError(err.response?.data?.message || "Failed to load data.");
			} finally {
				setLoadingData(false);
			}
		}

		fetchData();
	}, [params.id, params.unitId]);

	const handleChange = (
		e: React.ChangeEvent<
			HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
		>
	) => {
		const { name, value, type } = e.target;
		const checked =
			type === "checkbox" ? (e.target as HTMLInputElement).checked : undefined;

		setFormData((prev) => ({
			...prev,
			[name]: checked !== undefined ? checked : value,
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		if (
			!formData.monthlyIncome ||
			!formData.emergencyContactName ||
			!formData.emergencyContactPhone
		) {
			setError("Please fill in all required fields");
			setIsLoading(false);
			return;
		}

		if (!formData.agreeToTerms || !formData.agreeToBackgroundCheck) {
			setError("Please agree to all terms and conditions");
			setIsLoading(false);
			return;
		}

		const token =
			localStorage.getItem("token") || localStorage.getItem("accessToken");
		if (!token) {
			setError("You must be logged in to submit a rental request.");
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
				`/properties/${params.id}/units/${params.unitId}/rental`,
				{
					tenantId: Number(tenantId),
					propertyId: Number(params.id),
					unitId: Number(params.unitId),
					startDate: new Date(formData.leaseStartDate).toISOString(),
					endDate: new Date(formData.leaseEndDate).toISOString(),
					rentAmount: Number(formData.rentAmount),
					paymentMethod: formData.paymentMethod,
					digitalSignature: formData.digitalSignature,
					status: "pending",
				},
				config
			);

			toast({
				title: "Rental Request Submitted",
				description: `Your request for Unit ${unit?.unitNumber} has been submitted successfully.`,
			});

			if (formData.leaseType === "online") {
				router.push(
					`/dashboard/tenant/properties/${params.id}/units/${params.unitId}/lease`
				);
			} else {
				router.push(`/dashboard/tenant/rental-requests`);
			}
		} catch (err: any) {
			setError(
				err.response?.data?.message?.join(", ") ||
					"Failed to submit rental request."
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
						Loading application details...
					</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error || !unit || !property) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Building className="h-12 w-12 text-red-600" />
					<p className="mt-4 text-sm text-red-600">
						{error || "Failed to load application data."}
					</p>
					<Button
						variant="outline"
						asChild
						className="mt-4 border-gray-300 hover:bg-gray-50 text-sm"
					>
						<Link
							href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}`}
						>
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to Unit Details
						</Link>
					</Button>
				</div>
			</DashboardLayout>
		);
	}

	const totalUpfront = unit.monthlyRent + unit.deposit;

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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}`}
							>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Unit Details
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-lg font-semibold text-gray-900">
							Rental Application
						</h1>
						<p className="text-sm text-gray-600">
							Apply to rent Unit {unit.unitNumber} at {property.name}
						</p>
						<p className="text-xs text-gray-500">
							Complete the application form to submit your rental request
						</p>
					</div>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
						{/* Main Form */}
						<div className="xl:col-span-2 space-y-4">
							{/* Personal Information */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Personal Information
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Your basic information for the rental application
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
										<div className="space-y-1">
											<Label
												htmlFor="fullName"
												className="text-xs font-medium text-gray-700"
											>
												Full Name *
											</Label>
											<Input
												id="fullName"
												name="fullName"
												value={formData.fullName}
												onChange={handleChange}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												required
											/>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="occupation"
												className="text-xs font-medium text-gray-700"
											>
												Occupation *
											</Label>
											<Input
												id="occupation"
												name="occupation"
												value={formData.occupation}
												onChange={handleChange}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												required
											/>
										</div>
									</div>
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
										<div className="space-y-1">
											<Label
												htmlFor="phone"
												className="text-xs font-medium text-gray-700"
											>
												Phone Number *
											</Label>
											<Input
												id="phone"
												name="phone"
												value={formData.phone}
												onChange={handleChange}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												required
											/>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="email"
												className="text-xs font-medium text-gray-700"
											>
												Email Address *
											</Label>
											<Input
												id="email"
												name="email"
												type="email"
												value={formData.email}
												onChange={handleChange}
												className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												required
											/>
										</div>
									</div>
									<div className="space-y-1">
										<Label
											htmlFor="monthlyIncome"
											className="text-xs font-medium text-gray-700"
										>
											Monthly Income (ETB) *
										</Label>
										<div className="relative">
											<DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
											<Input
												id="monthlyIncome"
												name="monthlyIncome"
												type="number"
												placeholder="50000"
												className="pl-10 border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												value={formData.monthlyIncome}
												onChange={handleChange}
												required
											/>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Rental Preferences */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Rental Preferences
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Your preferences for the lease
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
										<div className="space-y-1">
											<Label
												htmlFor="leaseDuration"
												className="text-xs font-medium text-gray-700"
											>
												Preferred Lease Duration
											</Label>
											<Select
												value={formData.leaseDuration}
												onValueChange={(value) => {
													const leaseMonths = parseInt(value, 10);
													if (!unit?.availableFrom || isNaN(leaseMonths))
														return;
													const start = new Date(unit.availableFrom);
													if (isNaN(start.getTime())) {
														setError("Invalid availableFrom date.");
														setFormData({
															...formData,
															leaseDuration: value,
															rentAmount: unit?.monthlyRent?.toString() || "",
															leaseStartDate: "",
															leaseEndDate: "",
														});
														return;
													}
													const end = new Date(start);
													end.setMonth(end.getMonth() + leaseMonths);
													setFormData({
														...formData,
														leaseDuration: value,
														rentAmount: unit?.monthlyRent?.toString() || "",
														leaseStartDate: unit.availableFrom,
														leaseEndDate: format(end, "yyyy-MM-dd"),
													});
												}}
											>
												<SelectTrigger className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm">
													<SelectValue placeholder="Select duration" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="6">6 months</SelectItem>
													<SelectItem value="12">12 months</SelectItem>
													<SelectItem value="24">24 months</SelectItem>
													<SelectItem value="36">36 months</SelectItem>
												</SelectContent>
											</Select>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="numberOfOccupants"
												className="text-xs font-medium text-gray-700"
											>
												Number of Occupants
											</Label>
											<Select
												value={formData.numberOfOccupants}
												onValueChange={(value) =>
													setFormData({ ...formData, numberOfOccupants: value })
												}
											>
												<SelectTrigger className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm">
													<SelectValue placeholder="Select number" />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="1">1 person</SelectItem>
													<SelectItem value="2">2 people</SelectItem>
													<SelectItem value="3">3 people</SelectItem>
													<SelectItem value="4">4 people</SelectItem>
													<SelectItem value="5+">5+ people</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</div>
									<div className="space-y-1">
										<Label className="text-xs font-medium text-gray-700">
											Preferred Move-in Date
										</Label>
										<Popover>
											<PopoverTrigger asChild>
												<Button
													variant="outline"
													className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm justify-start text-left font-normal"
												>
													<Calendar className="mr-2 h-4 w-4 text-gray-400" />
													{moveInDate
														? format(moveInDate, "PPP")
														: "Select move-in date"}
												</Button>
											</PopoverTrigger>
											<PopoverContent className="w-auto p-0">
												<CalendarComponent
													mode="single"
													selected={moveInDate}
													onSelect={setMoveInDate}
													initialFocus
												/>
											</PopoverContent>
										</Popover>
									</div>
									<div className="grid grid-cols-2 gap-3">
										<div className="flex items-center space-x-2">
											<Checkbox
												id="hasChildren"
												checked={formData.hasChildren}
												onCheckedChange={(checked) =>
													setFormData({
														...formData,
														hasChildren: checked as boolean,
													})
												}
											/>
											<Label
												htmlFor="hasChildren"
												className="text-xs text-gray-700"
											>
												I have children
											</Label>
										</div>
										<div className="flex items-center space-x-2">
											<Checkbox
												id="hasPets"
												checked={formData.hasPets}
												onCheckedChange={(checked) =>
													setFormData({
														...formData,
														hasPets: checked as boolean,
													})
												}
											/>
											<Label
												htmlFor="hasPets"
												className="text-xs text-gray-700"
											>
												I have pets
											</Label>
										</div>
									</div>
									{formData.leaseDuration && (
										<div className="p-2 bg-gray-50 rounded-lg border border-gray-200 text-xs text-gray-700">
											{(() => {
												const start = moveInDate
													? new Date(moveInDate)
													: new Date(unit.availableFrom);
												const end = new Date(start);
												end.setMonth(
													end.getMonth() + parseInt(formData.leaseDuration, 10)
												);
												return (
													<>
														<p>
															Lease Start Date:{" "}
															<strong>{format(start, "PPP")}</strong>
														</p>
														<p>
															Lease End Date:{" "}
															<strong>{format(end, "PPP")}</strong>
														</p>
													</>
												);
											})()}
										</div>
									)}
								</CardContent>
							</Card>

							{/* Emergency Contact & References */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Emergency Contact & References
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Contact information for verification
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-3">
									<div className="space-y-2">
										<h4 className="text-sm font-medium text-gray-900">
											Emergency Contact
										</h4>
										<div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
											<div className="space-y-1">
												<Label
													htmlFor="emergencyContactName"
													className="text-xs font-medium text-gray-700"
												>
													Full Name *
												</Label>
												<Input
													id="emergencyContactName"
													name="emergencyContactName"
													value={formData.emergencyContactName}
													onChange={handleChange}
													className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
													required
												/>
											</div>
											<div className="space-y-1">
												<Label
													htmlFor="emergencyContactPhone"
													className="text-xs font-medium text-gray-700"
												>
													Phone Number *
												</Label>
												<Input
													id="emergencyContactPhone"
													name="emergencyContactPhone"
													value={formData.emergencyContactPhone}
													onChange={handleChange}
													className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
													required
												/>
											</div>
											<div className="space-y-1">
												<Label
													htmlFor="emergencyContactRelation"
													className="text-xs font-medium text-gray-700"
												>
													Relationship
												</Label>
												<Select
													value={formData.emergencyContactRelation}
													onValueChange={(value) =>
														setFormData({
															...formData,
															emergencyContactRelation: value,
														})
													}
												>
													<SelectTrigger className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm">
														<SelectValue placeholder="Select relationship" />
													</SelectTrigger>
													<SelectContent>
														<SelectItem value="parent">Parent</SelectItem>
														<SelectItem value="sibling">Sibling</SelectItem>
														<SelectItem value="spouse">Spouse</SelectItem>
														<SelectItem value="friend">Friend</SelectItem>
														<SelectItem value="other">Other</SelectItem>
													</SelectContent>
												</Select>
											</div>
										</div>
									</div>
									<div className="space-y-2">
										<h4 className="text-sm font-medium text-gray-900">
											References (Optional)
										</h4>
										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
											<div className="space-y-1">
												<Label
													htmlFor="employerName"
													className="text-xs font-medium text-gray-700"
												>
													Employer Name
												</Label>
												<Input
													id="employerName"
													name="employerName"
													value={formData.employerName}
													onChange={handleChange}
													className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												/>
											</div>
											<div className="space-y-1">
												<Label
													htmlFor="employerPhone"
													className="text-xs font-medium text-gray-700"
												>
													Employer Phone
												</Label>
												<Input
													id="employerPhone"
													name="employerPhone"
													value={formData.employerPhone}
													onChange={handleChange}
													className="border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
												/>
											</div>
										</div>
									</div>
									<div className="space-y-1">
										<Label
											htmlFor="additionalRequests"
											className="text-xs font-medium text-gray-700"
										>
											Additional Requests or Comments
										</Label>
										<Textarea
											id="additionalRequests"
											name="additionalRequests"
											placeholder="Any special requests, questions, or additional information..."
											className="min-h-20 border-gray-300 focus:border-emerald-500 bg-gray-50 text-sm"
											value={formData.additionalRequests}
											onChange={handleChange}
										/>
									</div>
								</CardContent>
							</Card>

							{/* Lease Type Selection */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Lease Processing Method
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Choose how you'd like to complete the lease agreement
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3">
									<RadioGroup
										value={formData.leaseType}
										onValueChange={(value) =>
											setFormData({ ...formData, leaseType: value })
										}
									>
										<div className="space-y-2">
											<div className="flex items-center space-x-2">
												<RadioGroupItem value="online" id="online" />
												<Label
													htmlFor="online"
													className="flex-1 cursor-pointer"
												>
													<div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 hover:bg-emerald-100">
														<div className="flex items-center space-x-2">
															<CreditCard className="h-4 w-4 text-emerald-600" />
															<div>
																<p className="text-xs font-medium text-gray-700">
																	Online Lease Agreement
																</p>
																<p className="text-xs text-gray-600">
																	Complete everything digitally with online
																	payment
																</p>
																<p className="text-xs text-emerald-600">
																	✓ Faster processing • ✓ Instant confirmation
																</p>
															</div>
														</div>
													</div>
												</Label>
											</div>
											<div className="flex items-center space-x-2">
												<RadioGroupItem value="in-person" id="in-person" />
												<Label
													htmlFor="in-person"
													className="flex-1 cursor-pointer"
												>
													<div className="p-2 rounded-lg bg-blue-50 border border-blue-100 hover:bg-blue-100">
														<div className="flex items-center space-x-2">
															<User className="h-4 w-4 text-blue-600" />
															<div>
																<p className="text-xs font-medium text-gray-700">
																	In-Person Meeting
																</p>
																<p className="text-xs text-gray-600">
																	Schedule a meeting with the property manager
																</p>
																<p className="text-xs text-blue-600">
																	✓ Personal consultation • ✓ Property tour
																	included
																</p>
															</div>
														</div>
													</div>
												</Label>
											</div>
										</div>
									</RadioGroup>
								</CardContent>
							</Card>

							{/* Terms and Conditions */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Terms and Conditions
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Please read and agree to the following
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-2">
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
											className="mt-1"
										/>
										<Label
											htmlFor="agreeToTerms"
											className="text-xs text-gray-700 cursor-pointer leading-relaxed"
										>
											I agree to the lease terms and conditions, including the
											monthly rent of {formatCurrency(unit.monthlyRent)} and
											security deposit of {formatCurrency(unit.deposit)}. I
											understand that providing false information may result in
											application rejection.
										</Label>
									</div>
									<div className="flex items-start space-x-2">
										<Checkbox
											id="agreeToBackgroundCheck"
											checked={formData.agreeToBackgroundCheck}
											onCheckedChange={(checked) =>
												setFormData({
													...formData,
													agreeToBackgroundCheck: checked as boolean,
												})
											}
											className="mt-1"
										/>
										<Label
											htmlFor="agreeToBackgroundCheck"
											className="text-xs text-gray-700 cursor-pointer leading-relaxed"
										>
											I consent to background verification, credit checks, and
											reference verification as required by the property owner
											for rental approval.
										</Label>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Sidebar */}
						<div className="xl:col-span-1 space-y-4">
							{/* Application Summary */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 sticky top-4">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Application Summary
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Review your rental application
									</CardDescription>
								</CardHeader>
								<CardContent className="p-3 space-y-2">
									<div className="bg-blue-50 p-2 rounded-lg border border-blue-100">
										<h4 className="text-xs font-medium text-blue-800 mb-1">
											Unit Details
										</h4>
										<div className="space-y-1 text-xs">
											<div className="flex justify-between">
												<span className="text-gray-700">Property:</span>
												<span className="text-blue-600 font-medium truncate max-w-[150px]">
													{property.name}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-700">Unit:</span>
												<span className="text-blue-600 font-medium">
													{unit.unitNumber}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-700">Available From:</span>
												<span className="text-blue-600 font-medium">
													{new Date(unit.availableFrom).toLocaleDateString()}
												</span>
											</div>
										</div>
									</div>
									<div className="bg-emerald-50 p-2 rounded-lg border border-emerald-100">
										<h4 className="text-xs font-medium text-emerald-800 mb-1">
											Financial Summary
										</h4>
										<div className="space-y-1 text-xs">
											<div className="flex justify-between">
												<span className="text-gray-700">Monthly Rent:</span>
												<span className="text-emerald-600 font-medium truncate max-w-[150px]">
													{formatCurrency(unit.monthlyRent)}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-700">Security Deposit:</span>
												<span className="text-emerald-600 font-medium truncate max-w-[150px]">
													{formatCurrency(unit.deposit)}
												</span>
											</div>
											<div className="border-t border-emerald-200 pt-1 mt-1">
												<div className="flex justify-between">
													<span className="text-gray-700 font-medium">
														Total Upfront:
													</span>
													<span className="text-emerald-600 font-medium truncate max-w-[150px]">
														{formatCurrency(totalUpfront)}
													</span>
												</div>
											</div>
										</div>
									</div>
									<div className="bg-yellow-50 p-2 rounded-lg border border-yellow-100">
										<h4 className="text-xs font-medium text-yellow-800 mb-1">
											Next Steps
										</h4>
										<div className="text-xs text-yellow-700 space-y-1">
											{formData.leaseType === "online" ? (
												<>
													<p>• Application review (1-2 hours)</p>
													<p>• Digital lease agreement</p>
													<p>• Online payment processing</p>
													<p>• Instant confirmation</p>
												</>
											) : (
												<>
													<p>• Application review (1-2 hours)</p>
													<p>• Schedule in-person meeting</p>
													<p>• Property tour and lease signing</p>
													<p>• Payment and key handover</p>
												</>
											)}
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
								href={`/dashboard/tenant/properties/${params.id}/units/${params.unitId}`}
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
									<span>Submitting Application...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<Save className="h-4 w-4" />
									<span>Submit Rental Application</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
