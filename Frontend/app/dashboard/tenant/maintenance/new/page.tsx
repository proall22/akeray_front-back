"use client";

import { useState, useEffect } from "react";
import {
	Wrench,
	Building,
	Home,
	Plus,
	ChevronDown,
	ChevronRight,
	Badge,
	X,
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
import { Checkbox } from "@/components/ui/checkbox";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

const categories = [
	{
		value: "Plumbing",
		label: "Plumbing",
		description: "Leaks, clogs, water issues",
	},
	{
		value: "Electrical",
		label: "Electrical",
		description: "Power, lighting, outlets",
	},
	{
		value: "HVAC",
		label: "HVAC",
		description: "Heating, cooling, ventilation",
	},
	{
		value: "Appliances",
		label: "Appliances",
		description: "Kitchen, laundry appliances",
	},
	{
		value: "Structural",
		label: "Structural",
		description: "Walls, doors, windows",
	},
	{
		value: "Cleaning",
		label: "Cleaning",
		description: "Deep cleaning, pest control",
	},
	{
		value: "Security",
		label: "Security",
		description: "Locks, alarms, safety",
	},
	{ value: "Other", label: "Other", description: "General maintenance" },
	{ value: "general", label: "General", description: "General category" },
];

const priorities = [
	{ value: "Low", label: "Low Priority", description: "Can wait" },
	{ value: "Medium", label: "Medium Priority", description: "Soon" },
	{ value: "High", label: "High Priority", description: "Urgent" },
	{ value: "Emergency", label: "Emergency", description: "Critical" },
];

type Priority = "Low" | "Medium" | "High" | "Emergency";

interface Owner {
	id: number;
	firstname: string;
	lastname: string;
}

interface Unit {
	id: number;
	unitNumber: string;
	monthlyRent: number;
	status: string;
}

interface Property {
	id: number;
	name: string;
	address: string;
	hasUnits: boolean;
	units: Unit[];
	owner: Owner;
}

interface SelectedProperty {
	propertyId: number;
	unitId?: number;
}

function formatCurrency(value: number): string {
	return `${value.toLocaleString()} ETB`;
}

export default function TenantNewMaintenanceRequestPage() {
	const [formData, setFormData] = useState({
		title: "",
		description: "",
		category: "",
		priority: "" as Priority | "",
		location: "",
		images: [] as File[],
		preferredTime: "",
		contactPhone: "",
		urgentContact: false,
		selectedProperties: [] as SelectedProperty[],
		bulkRequest: false,
	});
	const [tenantProperties, setTenantProperties] = useState<Property[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [error, setError] = useState("");
	const [tenantId, setTenantId] = useState<number | null>(null);
	const [expandedProperties, setExpandedProperties] = useState<number[]>([]);

	const router = useRouter();
	const { toast } = useToast();

	useEffect(() => {
		async function fetchData() {
			setIsLoading(true);
			setError("");

			try {
				// Fetch tenant info
				const profileRes = await api.get<{ id: number }>("/tenant/me");
				setTenantId(profileRes.data.id);

				// Fetch rental info
				const rentalRes = await api.get<{
					propertyId?: number;
					unitId?: number;
				}>("/tenant/rental-info");
				const { propertyId, unitId } = rentalRes.data;

				if (!propertyId) {
					setError(
						"Rental information is invalid or incomplete (missing propertyId)."
					);
					setIsLoading(false);
					return;
				}

				setFormData((prev) => ({
					...prev,
					selectedProperties: [{ propertyId, unitId }],
				}));

				// Fetch properties and units
				const propsRes = await api.get<Property[]>("/tenant/my-properties");
				const withUnits = await Promise.all(
					propsRes.data.map(async (property) => {
						const unitsRes = await api.get<Unit[]>(
							`/properties/${property.id}/units`
						);
						return { ...property, units: unitsRes.data };
					})
				);

				setTenantProperties(withUnits);
			} catch (err: any) {
				setError(err.response?.data?.message || "Failed to load data.");
			} finally {
				setIsLoading(false);
			}
		}

		fetchData();
	}, []);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setError("");

		if (!formData.title.trim()) {
			setError("Title is required");
			return;
		}

		if (!formData.description.trim()) {
			setError("Description is required");
			return;
		}

		if (!["High", "Medium", "Low", "Emergency"].includes(formData.priority)) {
			setError("Priority must be High, Medium, Low, or Emergency");
			return;
		}

		if (!formData.selectedProperties.length) {
			setError("Please select at least one property.");
			return;
		}

		const propertyHasUnits = (propertyId: number): boolean => {
			const property = tenantProperties.find((p) => p.id === propertyId);
			return property?.hasUnits === true;
		};

		for (const { propertyId, unitId } of formData.selectedProperties) {
			if (propertyHasUnits(propertyId) && (!unitId || unitId === null)) {
				setError(
					"All selected properties that have units must include a unit."
				);
				return;
			}
		}

		if (!tenantId) {
			setError("Tenant ID is missing.");
			return;
		}

		setIsLoading(true);

		try {
			const token = localStorage.getItem("accessToken");
			if (!token) throw new Error("Access token not found");

			for (const { propertyId, unitId } of formData.selectedProperties) {
				const payload = {
					tenantId,
					title: formData.title,
					description: formData.description,
					priority: formData.priority,
					category: formData.category || undefined,
					location: formData.location || undefined,
					preferredTime: formData.preferredTime || undefined,
					contactPhone: formData.contactPhone || undefined,
					urgentContact: formData.urgentContact ? "true" : "false",
					propertyId,
					...(unitId !== undefined && unitId !== null ? { unitId } : {}),
					images: [],
				};

				await api.post("/maintenance", payload, {
					headers: { Authorization: `Bearer ${token}` },
				});
			}

			toast({
				title: "Request Submitted",
				description: "Maintenance request sent successfully.",
			});

			router.push(`/dashboard/tenant/maintenance`);
		} catch (err: any) {
			setError(err.response?.data?.message || "Failed to submit request.");
		} finally {
			setIsLoading(false);
		}
	};

	const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(e.target.files || []);
		if (files.length + formData.images.length > 5) {
			setError("Maximum 5 images allowed");
			return;
		}
		setFormData({ ...formData, images: [...formData.images, ...files] });
	};

	const removeImage = (index: number) => {
		setFormData({
			...formData,
			images: formData.images.filter((_, i) => i !== index),
		});
	};

	const togglePropertyExpansion = (propertyId: number) => {
		setExpandedProperties((prev) =>
			prev.includes(propertyId)
				? prev.filter((id) => id !== propertyId)
				: [...prev, propertyId]
		);
	};

	const handlePropertySelection = (propertyId: number, unitId?: number) => {
		setFormData((prev) => {
			const exists = prev.selectedProperties.some(
				(p) => p.propertyId === propertyId && p.unitId === unitId
			);
			if (exists) {
				return {
					...prev,
					selectedProperties: prev.selectedProperties.filter(
						(p) => !(p.propertyId === propertyId && p.unitId === unitId)
					),
				};
			}
			return {
				...prev,
				selectedProperties: [
					...prev.selectedProperties,
					{ propertyId, unitId },
				],
			};
		});
	};

	const getSelectedPropertyNames = () => {
		return formData.selectedProperties
			.map((selection) => {
				const property = tenantProperties.find(
					(p) => p.id === selection.propertyId
				);
				if (!property) return "";
				if (selection.unitId !== undefined) {
					const unit = property.units.find((u) => u.id === selection.unitId);
					return `${property.name} - ${unit?.unitNumber ?? "Unknown Unit"}`;
				}
				return property.name;
			})
			.filter(Boolean)
			.join(", ");
	};

	if (isLoading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Wrench className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading data...</p>
				</div>
			</DashboardLayout>
		);
	}

	const selectedCategory = categories.find(
		(c) => c.value === formData.category
	);
	const selectedPriority = priorities.find(
		(p) => p.value === formData.priority
	);

	return (
		<DashboardLayout>
			<div className="space-y-3 p-3">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Submit Maintenance Request
							</h1>
							<p className="text-sm text-gray-600">
								Report an issue that needs attention in your rented properties
							</p>
							<p className="text-xs text-gray-500">
								Select properties/units and provide detailed information for
								quick resolution
							</p>
						</div>
						<Button
							variant="outline"
							asChild
							className="border-gray-300 hover:bg-gray-50 text-xs"
						>
							<Link href="/dashboard/tenant/maintenance">
								Back to Maintenance
							</Link>
						</Button>
					</div>
				</div>

				{error && (
					<Alert variant="destructive" className="mb-3">
						<AlertDescription className="text-xs">{error}</AlertDescription>
					</Alert>
				)}

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-3">
						{/* Main Form */}
						<div className="xl:col-span-2 space-y-3">
							{/* Property/Unit Selection */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Select Property/Unit
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Choose which property or unit needs maintenance
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									{/* Desktop Collapsible Selection */}
									<div className="hidden sm:block space-y-2">
										{tenantProperties.map((property) => (
											<Card
												key={property.id}
												className="border border-gray-200"
											>
												<CardContent className="p-3">
													<div className="flex items-center justify-between">
														<div className="flex items-center space-x-2">
															<Building className="h-5 w-5 text-blue-600" />
															<div>
																<p className="text-sm font-medium text-gray-900 truncate max-w-[140px]">
																	{property.name}
																</p>
																<p className="text-xs text-gray-600 truncate max-w-[140px]">
																	{property.address}
																</p>
															</div>
														</div>
														<Button
															type="button"
															variant="ghost"
															size="sm"
															onClick={() =>
																togglePropertyExpansion(property.id)
															}
															aria-label={
																expandedProperties.includes(property.id)
																	? "Collapse units"
																	: "Expand units"
															}
														>
															{expandedProperties.includes(property.id) ? (
																<ChevronDown className="h-4 w-4" />
															) : (
																<ChevronRight className="h-4 w-4" />
															)}
														</Button>
													</div>
													{expandedProperties.includes(property.id) &&
														(property.units.filter(
															(unit) =>
																unit.status?.toLowerCase().trim() === "occupied"
														).length > 0 ? (
															<div className="space-y-2 mt-2 ml-6">
																{property.units
																	.filter(
																		(unit) =>
																			unit.status?.toLowerCase().trim() ===
																			"occupied"
																	)
																	.map((unit) => (
																		<div
																			key={unit.id}
																			className="flex items-center space-x-2"
																		>
																			<Checkbox
																				id={`unit-${property.id}-${unit.id}`}
																				checked={formData.selectedProperties.some(
																					(p) =>
																						p.propertyId === property.id &&
																						p.unitId === unit.id
																				)}
																				onCheckedChange={() =>
																					handlePropertySelection(
																						property.id,
																						unit.id
																					)
																				}
																				aria-label={`Select unit ${unit.unitNumber}`}
																			/>
																			<Label
																				htmlFor={`unit-${property.id}-${unit.id}`}
																				className="flex-1 cursor-pointer"
																			>
																				<div className="flex items-center justify-between">
																					<div className="flex items-center space-x-2">
																						<Home className="h-4 w-4 text-blue-600" />
																						<div>
																							<p className="text-xs font-medium text-gray-900 truncate max-w-[140px]">
																								{unit.unitNumber}
																							</p>
																							<p className="text-xs text-gray-600">
																								{formatCurrency(
																									unit.monthlyRent
																								)}
																								/month
																							</p>
																						</div>
																					</div>
																					<Badge className="bg-emerald-100 text-emerald-800 text-xs">
																						Rented
																					</Badge>
																				</div>
																			</Label>
																		</div>
																	))}
															</div>
														) : (
															<p className="text-xs text-red-600 ml-6 mt-2">
																No units available
															</p>
														))}
												</CardContent>
											</Card>
										))}
									</div>
									{/* Mobile Select-Based Selection */}
									<div className="sm:hidden">
										<Select
											onValueChange={(value) => {
												const [propertyId, unitId] = value
													.split("-")
													.map(Number);
												handlePropertySelection(propertyId, unitId);
											}}
										>
											<SelectTrigger className="border-gray-200 focus:border-emerald-500 text-xs">
												<SelectValue placeholder="Select property/unit" />
											</SelectTrigger>
											<SelectContent>
												{tenantProperties.map((property) =>
													property.units
														.filter(
															(unit) =>
																unit.status?.toLowerCase().trim() === "occupied"
														)
														.map((unit) => (
															<SelectItem
																key={`${property.id}-${unit.id}`}
																value={`${property.id}-${unit.id}`}
															>
																{property.name} - {unit.unitNumber}
															</SelectItem>
														))
												)}
											</SelectContent>
										</Select>
									</div>
									{formData.selectedProperties.length > 1 && (
										<div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
											<div className="flex items-center space-x-2">
												<Checkbox
													id="bulkRequest"
													checked={formData.bulkRequest}
													onCheckedChange={(checked) =>
														setFormData({
															...formData,
															bulkRequest: checked as boolean,
														})
													}
													aria-label="Submit as single request"
												/>
												<Label htmlFor="bulkRequest" className="cursor-pointer">
													<p className="text-xs font-medium text-blue-800">
														Submit as Single Request
													</p>
													<p className="text-xs text-blue-600">
														Same issue affects multiple properties/units
													</p>
												</Label>
											</div>
										</div>
									)}
									{formData.selectedProperties.length > 0 && (
										<div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200">
											<p className="text-xs font-medium text-emerald-800 mb-1">
												Selected ({formData.selectedProperties.length})
											</p>
											<p className="text-xs text-emerald-700 truncate max-w-[140px]">
												{getSelectedPropertyNames()}
											</p>
										</div>
									)}
								</CardContent>
							</Card>

							{/* Request Details */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Request Details
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Describe the maintenance issue you're experiencing
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="space-y-1">
										<Label
											htmlFor="title"
											className="text-xs font-medium text-gray-700"
										>
											Issue Title *
										</Label>
										<Input
											id="title"
											placeholder="e.g., Kitchen faucet is leaking"
											className="h-10 border-gray-200 focus:border-emerald-500 text-xs"
											value={formData.title}
											onChange={(e) =>
												setFormData({ ...formData, title: e.target.value })
											}
											required
										/>
									</div>
									<div className="space-y-1">
										<Label
											htmlFor="description"
											className="text-xs font-medium text-gray-700"
										>
											Detailed Description *
										</Label>
										<Textarea
											id="description"
											placeholder="Provide a detailed description of the issue, when it started, and any steps you've taken..."
											className="min-h-[100px] border-gray-200 focus:border-emerald-500 text-xs"
											value={formData.description}
											onChange={(e) =>
												setFormData({
													...formData,
													description: e.target.value,
												})
											}
											required
										/>
									</div>
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
										<div className="space-y-1">
											<Label
												htmlFor="location"
												className="text-xs font-medium text-gray-700"
											>
												Specific Location
											</Label>
											<Input
												id="location"
												placeholder="e.g., Kitchen sink, Master bedroom"
												className="h-10 border-gray-200 focus:border-emerald-500 text-xs"
												value={formData.location}
												onChange={(e) =>
													setFormData({ ...formData, location: e.target.value })
												}
											/>
										</div>
										<div className="space-y-1">
											<Label
												htmlFor="contactPhone"
												className="text-xs font-medium text-gray-700"
											>
												Contact Phone (Optional)
											</Label>
											<Input
												id="contactPhone"
												placeholder="+251911234567"
												className="h-10 border-gray-200 focus:border-emerald-500 text-xs"
												value={formData.contactPhone}
												onChange={(e) =>
													setFormData({
														...formData,
														contactPhone: e.target.value,
													})
												}
											/>
										</div>
									</div>
									<div className="space-y-1">
										<Label
											htmlFor="preferredTime"
											className="text-xs font-medium text-gray-700"
										>
											Preferred Time for Repair
										</Label>
										<Select
											value={formData.preferredTime}
											onValueChange={(value) =>
												setFormData({ ...formData, preferredTime: value })
											}
										>
											<SelectTrigger className="h-10 border-gray-200 focus:border-emerald-500 text-xs">
												<SelectValue placeholder="When would you prefer the repair?" />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="morning">
													Morning (8:00 AM - 12:00 PM)
												</SelectItem>
												<SelectItem value="afternoon">
													Afternoon (12:00 PM - 5:00 PM)
												</SelectItem>
												<SelectItem value="evening">
													Evening (5:00 PM - 8:00 PM)
												</SelectItem>
												<SelectItem value="weekend">Weekend</SelectItem>
												<SelectItem value="anytime">Anytime</SelectItem>
											</SelectContent>
										</Select>
									</div>
								</CardContent>
							</Card>

							{/* Category & Priority */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Category & Priority
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Help us categorize and prioritize your request
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="space-y-2">
										<Label className="text-xs font-medium text-gray-700">
											Issue Category *
										</Label>
										<RadioGroup
											value={formData.category}
											onValueChange={(value) =>
												setFormData({ ...formData, category: value })
											}
											className="grid grid-cols-1 sm:grid-cols-2 gap-2"
										>
											{categories.map((category) => (
												<div
													key={category.value}
													className="flex items-center space-x-2"
												>
													<RadioGroupItem
														value={category.value}
														id={category.value}
														aria-label={category.label}
													/>
													<Label
														htmlFor={category.value}
														className="flex-1 cursor-pointer"
													>
														<div className="flex items-center space-x-2 p-2 rounded-lg border border-gray-200 hover:border-emerald-300 transition-colors">
															<Wrench className="h-4 w-4 text-gray-600" />
															<div>
																<p className="text-xs font-medium text-gray-900">
																	{category.label}
																</p>
																<p className="text-xs text-gray-600">
																	{category.description}
																</p>
															</div>
														</div>
													</Label>
												</div>
											))}
										</RadioGroup>
									</div>
									<div className="space-y-2">
										<Label className="text-xs font-medium text-gray-700">
											Priority Level *
										</Label>
										<RadioGroup
											value={formData.priority}
											onValueChange={(value) =>
												setFormData({
													...formData,
													priority: value as Priority,
												})
											}
											className="space-y-2"
										>
											{priorities.map((priority) => (
												<div
													key={priority.value}
													className="flex items-center space-x-2"
												>
													<RadioGroupItem
														value={priority.value}
														id={priority.value}
														aria-label={priority.label}
													/>
													<Label
														htmlFor={priority.value}
														className="flex-1 cursor-pointer"
													>
														<div className="flex items-center space-x-2 p-2 rounded-lg border border-gray-200 hover:border-emerald-300 transition-colors">
															<Wrench
																className={`h-4 w-4 ${
																	priority.value === "Low"
																		? "text-green-600"
																		: priority.value === "Medium"
																		? "text-yellow-600"
																		: "text-red-600"
																}`}
															/>
															<div>
																<p className="text-xs font-medium text-gray-900">
																	{priority.label}
																</p>
																<p className="text-xs text-gray-600">
																	{priority.description}
																</p>
															</div>
														</div>
													</Label>
												</div>
											))}
										</RadioGroup>
									</div>
								</CardContent>
							</Card>

							{/* Images Upload */}
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Photos (Optional)
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Upload photos to help us understand the issue better (Max 5
										images)
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									<div className="border-2 border-dashed border-gray-200 rounded-lg p-3 text-center">
										<Wrench className="mx-auto h-8 w-8 text-gray-400 mb-2" />
										<div className="space-y-1">
											<p className="text-xs font-medium text-gray-700">
												Upload photos of the issue
											</p>
											<p className="text-xs text-gray-600">
												JPG, PNG up to 5MB each
											</p>
											<input
												type="file"
												id="images"
												accept="image/*"
												multiple
												onChange={handleImageUpload}
												className="hidden"
											/>
											<Button
												type="button"
												variant="outline"
												size="sm"
												onClick={() =>
													document.getElementById("images")?.click()
												}
												className="border-gray-200 hover:bg-emerald-50 text-xs"
											>
												Choose Photos
											</Button>
										</div>
									</div>
									{formData.images.length > 0 && (
										<div>
											<p className="text-xs font-medium text-gray-700 mb-2">
												Uploaded Photos ({formData.images.length}/5)
											</p>
											<div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
												{formData.images.map((image, index) => (
													<div key={index} className="relative">
														<img
															src={URL.createObjectURL(image)}
															alt={`Issue ${index + 1}`}
															className="w-full h-20 object-cover rounded-lg border border-gray-200"
														/>
														<Button
															type="button"
															variant="destructive"
															size="sm"
															className="absolute top-1 right-1 h-6 w-6 rounded-full p-0"
															onClick={() => removeImage(index)}
															aria-label="Remove image"
														>
															<X className="h-3 w-3" />
														</Button>
													</div>
												))}
											</div>
										</div>
									)}
								</CardContent>
							</Card>
						</div>

						{/* Sidebar */}
						<div className="xl:col-span-1">
							<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200 w-full max-w-full sticky top-4">
								<CardHeader>
									<CardTitle className="text-base font-medium text-gray-900">
										Request Summary
									</CardTitle>
									<CardDescription className="text-xs text-gray-600">
										Review your maintenance request
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-3">
									{formData.selectedProperties.length > 0 && (
										<div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
											<div className="flex items-center space-x-2 mb-1">
												<Building className="h-4 w-4 text-blue-600" />
												<p className="text-xs font-medium text-blue-800">
													Selected Properties
												</p>
											</div>
											<div className="text-xs text-blue-700">
												{formData.selectedProperties.map((selection, index) => {
													const property = tenantProperties.find(
														(p) => p.id === selection.propertyId
													);
													const unit = selection.unitId
														? property?.units.find(
																(u) => u.id === selection.unitId
														  )
														: null;
													return (
														<p key={index} className="truncate max-w-[140px]">
															• {property?.name}
															{unit ? ` - ${unit.unitNumber}` : ""}
														</p>
													);
												})}
											</div>
										</div>
									)}
									{selectedCategory && (
										<div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200">
											<div className="flex items-center space-x-2 mb-1">
												<Wrench className="h-4 w-4 text-emerald-600" />
												<p className="text-xs font-medium text-emerald-800">
													{selectedCategory.label}
												</p>
											</div>
											<p className="text-xs text-emerald-700">
												{selectedCategory.description}
											</p>
										</div>
									)}
									{selectedPriority && (
										<div
											className={`p-3 rounded-lg border ${
												selectedPriority.value === "Low"
													? "bg-green-50 border-green-200"
													: selectedPriority.value === "Medium"
													? "bg-yellow-50 border-yellow-200"
													: "bg-red-50 border-red-200"
											}`}
										>
											<div className="flex items-center space-x-2 mb-1">
												<Wrench
													className={`h-4 w-4 ${
														selectedPriority.value === "Low"
															? "text-green-600"
															: selectedPriority.value === "Medium"
															? "text-yellow-600"
															: "text-red-600"
													}`}
												/>
												<p
													className={`text-xs font-medium ${
														selectedPriority.value === "Low"
															? "text-green-800"
															: selectedPriority.value === "Medium"
															? "text-yellow-800"
															: "text-red-800"
													}`}
												>
													{selectedPriority.label}
												</p>
											</div>
											<p
												className={`text-xs ${
													selectedPriority.value === "Low"
														? "text-green-700"
														: selectedPriority.value === "Medium"
														? "text-yellow-700"
														: "text-red-700"
												}`}
											>
												{selectedPriority.description}
											</p>
										</div>
									)}
									{formData.bulkRequest &&
										formData.selectedProperties.length > 1 && (
											<div className="bg-purple-50 p-3 rounded-lg border border-purple-200">
												<p className="text-xs font-medium text-purple-800 mb-1">
													Bulk Request
												</p>
												<p className="text-xs text-purple-700">
													One request for all selected properties/units with the
													same issue.
												</p>
											</div>
										)}
									<div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
										<p className="text-xs font-medium text-gray-800 mb-2">
											What happens next?
										</p>
										<div className="space-y-1 text-xs text-gray-600">
											<div className="flex items-center space-x-1">
												<div className="w-2 h-2 bg-emerald-500 rounded-full" />
												<span>Request submitted to property manager(s)</span>
											</div>
											<div className="flex items-center space-x-1">
												<div className="w-2 h-2 bg-blue-500 rounded-full" />
												<span>You'll receive SMS confirmation</span>
											</div>
											<div className="flex items-center space-x-1">
												<div className="w-2 h-2 bg-purple-500 rounded-full" />
												<span>Technician will be assigned</span>
											</div>
											<div className="flex items-center space-x-1">
												<div className="w-2 h-2 bg-orange-500 rounded-full" />
												<span>You'll be contacted for scheduling</span>
											</div>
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
							className="border-gray-200 hover:bg-gray-50 text-xs"
							asChild
						>
							<Link href="/dashboard/tenant/maintenance">Cancel</Link>
						</Button>
						<Button
							type="submit"
							className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
							disabled={isLoading}
						>
							{isLoading ? (
								<div className="flex items-center space-x-2">
									<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
									<span>Submitting...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<Plus className="h-4 w-4" />
									<span>
										Submit{" "}
										{formData.bulkRequest &&
										formData.selectedProperties.length > 1
											? "Bulk Request"
											: formData.selectedProperties.length > 1
											? `${formData.selectedProperties.length} Requests`
											: "Request"}
									</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
