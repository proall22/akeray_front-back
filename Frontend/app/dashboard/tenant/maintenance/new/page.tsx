"use client";

import { useState, useEffect } from "react";
import {
  Wrench,
  ArrowLeft,
  Save,
  X,
  Building,
  ChevronDown,
  ChevronRight,
  Camera,
  Upload,
  Home,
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
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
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
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "../../../../../lib/api";


const categories = [
  { value: "Plumbing", label: "Plumbing", icon: "🔧", description: "Leaks, clogs, water issues" },
  { value: "Electrical", label: "Electrical", icon: "⚡", description: "Power, lighting, outlets" },
  { value: "HVAC", label: "HVAC", icon: "❄️", description: "Heating, cooling, ventilation" },
  { value: "Appliances", label: "Appliances", icon: "🏠", description: "Kitchen, laundry appliances" },
  { value: "Structural", label: "Structural", icon: "🏗️", description: "Walls, doors, windows" },
  { value: "Cleaning", label: "Cleaning", icon: "🧹", description: "Deep cleaning, pest control" },
  { value: "Security", label: "Security", icon: "🔒", description: "Locks, alarms, safety" },
  { value: "Other", label: "Other", icon: "🔨", description: "General maintenance" },
  { value: "general", label: "General", icon: "🛠", description: "General category" },
];

const priorities = [
  { value: "Low", label: "Low Priority", description: "Can wait", icon: "🟢" },
  { value: "Medium", label: "Medium Priority", description: "Soon", icon: "🟡" },
  { value: "High", label: "High Priority", description: "Urgent", icon: "🔴" },
  { value: "Emergency", label: "Emergency", description: "Critical", icon: "🚨" },
];

type Priority = "Low" | "Medium" | "High" | "Emergency";

type Owner = {
  id: number;
  firstname: string;
  lastname: string;
  phone: string;
};

type Unit = {
  id: number;
  unitNumber: string;
  unitType: string;
  size: number;
  bedrooms: number;
  bathrooms: number;
  monthlyRent: number;
  deposit: number;
  status: string;
  description?: string;
};


type Property = {
  id: number;
  name: string;
  address: string;
  hasUnits: boolean;
  units: Unit[];
  owner: Owner;
};


type SelectedProperty = {
  propertyId: number;
  unitId?: number;
};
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedProperties, setExpandedProperties] = useState<number[]>([]);
  const [tenantId, setTenantId] = useState<number | null>(null);

  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    async function fetchTenantInfo() {
      try {
        const profileRes = await api.get<{ id: number }>("/tenant/me");
        setTenantId(profileRes.data.id);
      } catch (err) {
        console.error("Failed to fetch tenant info", err);
        setError("Failed to fetch tenant info.");
      }
    }
    fetchTenantInfo();
  }, []);

useEffect(() => {
  async function fetchRentalInfo() {
    setLoading(true);
    setError(null);
    try {
      const rentalRes = await api.get<{ propertyId?: number; unitId?: number }>("/tenant/rental-info");
      const { propertyId, unitId } = rentalRes.data;

      if (!propertyId) {
        setError("Rental information is invalid or incomplete (missing propertyId).");
        console.error("rental-info missing propertyId:", rentalRes.data);
        setLoading(false);
        return;
      }

      // unitId can be null for standalone property, so no error
      setFormData((prev) => ({
        ...prev,
        selectedProperties: [{ propertyId, unitId }],
      }));
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || "Failed to fetch rental info.");
      console.error("Error fetching rental info:", err);
    } finally {
      setLoading(false);
    }
  }

  fetchRentalInfo();
}, []);


  useEffect(() => {
    async function fetchPropertiesAndUnits() {
      setLoading(true);
      setError(null);
      try {
        const propsRes = await api.get<Property[]>("/tenant/my-properties");

        const withUnits = await Promise.all(
          propsRes.data.map(async (property) => {
            const unitsRes = await api.get<Unit[]>(`/properties/${property.id}/units`);
            return { ...property, units: unitsRes.data };
          })
        );

        setTenantProperties(withUnits);
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || "Failed to fetch properties and units.");
        console.error("Error fetching properties/units:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchPropertiesAndUnits();
  }, []);

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  setError(null);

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

  if (!formData.selectedProperties || formData.selectedProperties.length === 0) {
    setError("Please select at least one property.");
    return;
  }

  const propertyHasUnits = (propertyId: number): boolean => {
    const property = tenantProperties.find((p) => p.id === propertyId);
    return property?.hasUnits === true;
  };

  for (const { propertyId, unitId } of formData.selectedProperties) {
    if (propertyHasUnits(propertyId) && (!unitId || unitId === null)) {
      setError("All selected properties that have units must include a unit.");
      return;
    }
  }

  if (!tenantId) {
    setError("Tenant ID is missing.");
    return;
  }

  setLoading(true);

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
    console.error("Error submitting maintenance request:", err);
    setError(err.response?.data?.message || err.message);
  } finally {
    setLoading(false);
  }
};



  const selectedCategory = categories.find(
		(c) => c.value === formData.category
	);
	const selectedPriority = priorities.find(
		(p) => p.value === formData.priority
	);

	const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = Array.from(e.target.files || []);
		if (files.length + formData.images.length > 5) {
			setError("Maximum 5 images allowed");
			return;
		}
		setFormData({ ...formData, images: [...formData.images, ...files] });
	};

	const removeImage = (index: number) => {
		const newImages = formData.images.filter((_, i) => i !== index);
		setFormData({ ...formData, images: newImages });
	};
const togglePropertyExpansion = (propertyId: number) => {
  setExpandedProperties((prev) =>
    prev.includes(propertyId)
      ? prev.filter((id) => id !== propertyId)
      : [...prev, propertyId]
  );
};

const handlePropertySelection = (propertyId: number, unitId: number) => {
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
    } else {
      return {
        ...prev,
        selectedProperties: [
          ...prev.selectedProperties,
          { propertyId, unitId },
        ],
      };
    }
  });
};

const getSelectedPropertyNames = () => {
  return formData.selectedProperties
    .map((selection) => {
      const property = tenantProperties.find(p => p.id === selection.propertyId);
      if (!property) return "";

      if (selection.unitId !== undefined) {
        const unit = property.units.find(u => u.id === Number(selection.unitId));
        return `${property.name} - ${unit?.unitNumber ?? "Unknown Unit"}`;
      }

      return property.name;
    })
    .join(", ");
};
if (loading) {
  return (
    <div className="flex flex-col justify-center items-center h-64 space-y-4">
      <div className="w-7 h-7 rounded-full animate-spin bg-gradient-to-r from-emerald-600 to-blue-600 shadow-lg">
        <div className="w-full h-full bg-white rounded-full m-1"></div>
      </div>
      <p className="text-blue-600 text-sm font-medium animate-pulse">
        <span className="animate-bounce">...</span>
      </p>
    </div>
  );
}
  if (error) return <div className="text-red-600">{error}</div>;


	return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex items-center space-x-4 mb-6">
						<Button
							variant="outline"
							asChild
							className="border-emerald-300 hover:bg-emerald-50"
						>
							<Link href="/dashboard/tenant/maintenance">
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Maintenance
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
							Submit Maintenance Request
						</h1>
						<p className="text-lg text-gray-600">
							Report an issue that needs attention in your rented properties
						</p>
						<p className="text-sm text-gray-500">
							Select properties/units and provide detailed information for quick
							resolution
						</p>
					</div>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
						{/* Main Form */}
						<div className="xl:col-span-2 space-y-8">
							{/* Property/Unit Selection */}
							<div
								className="animate-in fade-in slide-in-from-left-4 duration-700 delay-300"
								style={{ animationFillMode: "forwards" }}
							>
								<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
									<CardHeader>
										<CardTitle className="text-xl font-bold text-gray-900">
											Select Property/Unit
										</CardTitle>
										<CardDescription>
											Choose which property or unit needs maintenance
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-6">
										{error && (
											<Alert variant="destructive">
												<AlertDescription>{error}</AlertDescription>
											</Alert>
										)}

										<div className="space-y-4">
{tenantProperties.map((property) => (
        <div key={property.id} className="border rounded-xl p-4 bg-gray-50">
          {/* Property Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Building className="h-5 w-5 text-blue-600" />
              <div>
                <h4 className="font-semibold text-gray-900">{property.name}</h4>
                <p className="text-sm text-gray-600">{property.address}</p>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => togglePropertyExpansion(property.id)}
            >
              {expandedProperties.includes(property.id)
                ? <ChevronDown className="h-4 w-4" />
                : <ChevronRight className="h-4 w-4" />}
            </Button>
          </div>

          {/* Expandable unit list */}
          {expandedProperties.includes(property.id) && (
            property.units.length > 0 ? (
              <div className="space-y-2 mt-3 ml-6">
                {property.units.map((unit) => (
                  <div
                    key={unit.id}
                    className="flex items-center space-x-3 p-3 rounded-lg border-2 border-gray-200 hover:border-emerald-300"
                  >
                    <Checkbox
                      id={`unit-${property.id}-${unit.id}`}
                      checked={formData.selectedProperties.some(
                        (p) => p.propertyId === property.id && p.unitId === unit.id
                      )}
                     onCheckedChange={() =>
  handlePropertySelection(Number(property.id), Number(unit.id))
}

                    />
                    <Label
                      htmlFor={`unit-${property.id}-${unit.id}`}
                      className="flex-1 cursor-pointer"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Home className="h-4 w-4 text-blue-600" />
                          <div>
                            <p className="font-medium text-gray-900">{unit.unitNumber}</p>

                           <p className="text-sm text-gray-600">
  {typeof unit.monthlyRent === "number" ? `${unit.monthlyRent.toLocaleString()} ETB/month` : "No rent info"}
</p>

                          </div>
                        </div>
                        <Badge className="bg-emerald-100 text-emerald-800">
                          Rented
                        </Badge>
                      </div>
                    </Label>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-red-600 ml-6 mt-2">No units available</p>
            )
          )}
        </div>
      ))}

										</div>

										{/* Bulk Request Option */}
										{formData.selectedProperties.length > 1 && (
											<div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
												<div className="flex items-center space-x-3">
													<Checkbox
														id="bulkRequest"
														checked={formData.bulkRequest}
														onCheckedChange={(checked) =>
															setFormData({
																...formData,
																bulkRequest: checked as boolean,
															})
														}
													/>
													<Label
														htmlFor="bulkRequest"
														className="cursor-pointer"
													>
														<div>
															<p className="font-semibold text-blue-800">
																Submit as Single Request
															</p>
															<p className="text-sm text-blue-700">
																Same issue affects multiple properties/units
															</p>
														</div>
													</Label>
												</div>
											</div>
										)}

										{/* Selected Properties Summary */}
										{formData.selectedProperties.length > 0 && (
											<div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
												<h4 className="font-semibold text-emerald-800 mb-2">
													Selected Properties/Units (
													{formData.selectedProperties.length})
												</h4>
												<p className="text-emerald-700 text-sm">
													{getSelectedPropertyNames()}
												</p>
											</div>
										)}
									</CardContent>
								</Card>
							</div>

							{/* Request Details */}
							<div
								className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
								style={{ animationFillMode: "forwards" }}
							>
								<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
									<CardHeader>
										<CardTitle className="text-xl font-bold text-gray-900">
											Request Details
										</CardTitle>
										<CardDescription>
											Describe the maintenance issue you're experiencing
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-6">
										<div className="space-y-2">
  <Label
    htmlFor="title"
    className="text-sm font-semibold text-gray-700"
  >
    Issue Title *
  </Label>
  <Input
    id="title"
    placeholder="e.g., Kitchen faucet is leaking"
    className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
    value={formData.title}
    onChange={(e) =>
      setFormData({ ...formData, title: e.target.value })
    }
    required
  />
</div>

<div className="space-y-2">
  <Label
    htmlFor="description"
    className="text-sm font-semibold text-gray-700"
  >
    Detailed Description *
  </Label>
  <Textarea
    id="description"
    placeholder="Please provide a detailed description of the issue, when it started, and any steps you've already taken..."
    className="min-h-32 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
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


										<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
											<div className="space-y-2">
												<Label
													htmlFor="location"
													className="text-sm font-semibold text-gray-700"
												>
													Specific Location
												</Label>
												<Input
													id="location"
													placeholder="e.g., Kitchen sink, Master bedroom, Living room"
													className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
													value={formData.location}
													onChange={(e) =>
														setFormData({
															...formData,
															location: e.target.value,
														})
													}
												/>
											</div>

											<div className="space-y-2">
												<Label
													htmlFor="contactPhone"
													className="text-sm font-semibold text-gray-700"
												>
													Contact Phone (Optional)
												</Label>
												<Input
													id="contactPhone"
													placeholder="+251911234567"
													className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500"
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

										<div className="space-y-2">
											<Label
												htmlFor="preferredTime"
												className="text-sm font-semibold text-gray-700"
											>
												Preferred Time for Repair
											</Label>
											<Select
												value={formData.preferredTime}
												onValueChange={(value) =>
													setFormData({ ...formData, preferredTime: value })
												}
											>
												<SelectTrigger className="h-12 rounded-xl border-2 border-gray-200 focus:border-emerald-500">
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
							</div>

							{/* Category & Priority */}
							<div
								className="animate-in fade-in slide-in-from-left-4 duration-700 delay-900"
								style={{ animationFillMode: "forwards" }}
							>
								<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
									<CardHeader>
										<CardTitle className="text-xl font-bold text-gray-900">
											Category & Priority
										</CardTitle>
										<CardDescription>
											Help us categorize and prioritize your request
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-6">
										<div className="space-y-4">
											<Label className="text-sm font-semibold text-gray-700">
												Issue Category *
											</Label>
											<RadioGroup
												value={formData.category}
												onValueChange={(value) =>
													setFormData({ ...formData, category: value })
												}
											>
												<div className="grid grid-cols-1 md:grid-cols-2 gap-3">
													{categories.map((category) => (
														<div
															key={category.value}
															className="flex items-center space-x-3"
														>
															<RadioGroupItem
																value={category.value}
																id={category.value}
															/>
															<Label
																htmlFor={category.value}
																className="flex-1 cursor-pointer"
															>
																<div className="flex items-center space-x-3 p-3 rounded-xl border-2 border-gray-200 hover:border-emerald-300 transition-colors">
																	<span className="text-2xl">
																		{category.icon}
																	</span>
																	<div>
																		<p className="font-medium text-gray-900">
																			{category.label}
																		</p>
																		<p className="text-xs text-gray-500">
																			{category.description}
																		</p>
																	</div>
																</div>
															</Label>
														</div>
													))}
												</div>
											</RadioGroup>
										</div>

										<div className="space-y-4">
											<Label className="text-sm font-semibold text-gray-700">
												Priority Level *
											</Label>
											<RadioGroup
												value={formData.priority}
												onValueChange={(value) =>
  setFormData({ ...formData, priority: value as Priority })
}

											>
												<div className="space-y-3">
													{priorities.map((priority) => (
														<div
															key={priority.value}
															className="flex items-center space-x-3"
														>
															<RadioGroupItem
																value={priority.value}
																id={priority.value}
															/>
															<Label
																htmlFor={priority.value}
																className="flex-1 cursor-pointer"
															>
																<div className="flex items-center space-x-4 p-4 rounded-xl border-2 border-gray-200 hover:border-emerald-300 transition-colors">
																	<span className="text-2xl">
																		{priority.icon}
																	</span>
																	<div className="flex-1">
																		<p className="font-semibold text-gray-900">
																			{priority.label}
																		</p>
																		<p className="text-sm text-gray-600">
																			{priority.description}
																		</p>
																	</div>
																</div>
															</Label>
														</div>
													))}
												</div>
											</RadioGroup>
										</div>
									</CardContent>
								</Card>
							</div>

							{/* Images Upload */}
							<div
								className="animate-in fade-in slide-in-from-left-4 duration-700 delay-1200"
								style={{ animationFillMode: "forwards" }}
							>
								<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
									<CardHeader>
										<CardTitle className="text-xl font-bold text-gray-900">
											Photos (Optional)
										</CardTitle>
										<CardDescription>
											Upload photos to help us understand the issue better (Max
											5 images)
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-6">
										<div className="border-2 border-dashed border-gray-300 rounded-xl p-6 text-center hover:border-emerald-400 transition-colors">
											<Camera className="mx-auto h-10 w-10 text-gray-400 mb-3" />
											<div className="space-y-2">
												<p className="text-sm font-medium text-gray-700">
													Upload photos of the issue
												</p>
												<p className="text-xs text-gray-500">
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
													className="border-emerald-300 hover:bg-emerald-50"
												>
													<Upload className="h-4 w-4 mr-2" />
													Choose Photos
												</Button>
											</div>
										</div>

										{formData.images.length > 0 && (
											<div>
												<p className="text-sm font-medium text-gray-700 mb-3">
													Uploaded Photos ({formData.images.length}/5)
												</p>
												<div className="grid grid-cols-2 md:grid-cols-3 gap-4">
													{formData.images.map((image, index) => (
														<div key={index} className="relative group">
															<img
																src={URL.createObjectURL(image)}
																alt={`Issue ${index + 1}`}
																className="w-full h-24 object-cover rounded-lg border-2 border-gray-200"
															/>
															<Button
																type="button"
																variant="destructive"
																size="sm"
																className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 opacity-0 group-hover:opacity-100 transition-opacity"
																onClick={() => removeImage(index)}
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
						</div>

						{/* Sidebar */}
						<div className="xl:col-span-1 space-y-8">
							{/* Request Summary */}
							<div
								className="animate-in fade-in slide-in-from-right-4 duration-700 delay-600"
								style={{ animationFillMode: "forwards" }}
							>
								<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm sticky top-8">
									<CardHeader>
										<CardTitle className="text-xl font-bold text-gray-900">
											Request Summary
										</CardTitle>
										<CardDescription>
											Review your maintenance request
										</CardDescription>
									</CardHeader>
									<CardContent className="space-y-4">
										{formData.selectedProperties.length > 0 && (
											<div className="bg-blue-50 p-4 rounded-xl border border-blue-200">
												<div className="flex items-center space-x-3 mb-2">
													<Building className="h-5 w-5 text-blue-600" />
													<h4 className="font-semibold text-blue-800">
														Selected Properties
													</h4>
												</div>
												<div className="space-y-1 text-sm">
													{formData.selectedProperties.map(
														(selection, index) => {
															const property = tenantProperties.find(
																(p) => p.id === selection.propertyId
															);
															const unit = selection.unitId
																? property?.units.find(
																		(u) => u.id === selection.unitId
																  )
																: null;
															return (
																<p key={index} className="text-blue-700">
																	• {property?.name}
																	{unit ? ` - ${unit.unitNumber}` : ""}
																</p>
															);
														}
													)}
												</div>
											</div>
										)}

										{selectedCategory && (
											<div className="bg-emerald-50 p-4 rounded-xl border border-emerald-200">
												<div className="flex items-center space-x-3 mb-2">
													<span className="text-2xl">
														{selectedCategory.icon}
													</span>
													<h4 className="font-semibold text-emerald-800">
														{selectedCategory.label}
													</h4>
												</div>
												<p className="text-emerald-700 text-sm">
													{selectedCategory.description}
												</p>
											</div>
										)}

										{selectedPriority && (
											<div
												className={`p-4 rounded-xl border ${
													selectedPriority.value === "low"
														? "bg-green-50 border-green-200"
														: selectedPriority.value === "medium"
														? "bg-yellow-50 border-yellow-200"
														: selectedPriority.value === "high"
														? "bg-red-50 border-red-200"
														: "bg-red-100 border-red-300"
												}`}
											>
												<div className="flex items-center space-x-3 mb-2">
													<span className="text-2xl">
														{selectedPriority.icon}
													</span>
													<h4
														className={`font-semibold ${
															selectedPriority.value === "low"
																? "text-green-800"
																: selectedPriority.value === "medium"
																? "text-yellow-800"
																: "text-red-800"
														}`}
													>
														{selectedPriority.label}
													</h4>
												</div>
												<p
													className={`text-sm ${
														selectedPriority.value === "low"
															? "text-green-700"
															: selectedPriority.value === "medium"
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
												<div className="bg-purple-50 p-4 rounded-xl border border-purple-200">
													<h4 className="font-semibold text-purple-800 mb-2">
														Bulk Request
													</h4>
													<p className="text-purple-700 text-sm">
														This will create one request for all selected
														properties/units with the same issue.
													</p>
												</div>
											)}

										<div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
											<h4 className="font-semibold text-gray-800 mb-3">
												What happens next?
											</h4>
											<div className="space-y-2 text-sm text-gray-600">
												<div className="flex items-center space-x-2">
													<div className="w-2 h-2 bg-emerald-500 rounded-full" />
													<span>Request submitted to property manager(s)</span>
												</div>
												<div className="flex items-center space-x-2">
													<div className="w-2 h-2 bg-blue-500 rounded-full" />
													<span>You'll receive SMS confirmation</span>
												</div>
												<div className="flex items-center space-x-2">
													<div className="w-2 h-2 bg-purple-500 rounded-full" />
													<span>Technician will be assigned</span>
												</div>
												<div className="flex items-center space-x-2">
													<div className="w-2 h-2 bg-orange-500 rounded-full" />
													<span>You'll be contacted for scheduling</span>
												</div>
											</div>
										</div>
									</CardContent>
								</Card>
							</div>
						</div>
					</div>

					{/* Submit Button */}
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1500"
						style={{ animationFillMode: "forwards" }}
					>
						<div className="flex justify-end space-x-4 mt-8">
							<Button
								type="button"
								variant="outline"
								asChild
								className="border-gray-300 hover:bg-gray-50"
							>
								<Link href="/dashboard/tenant/maintenance">Cancel</Link>
							</Button>
							<Button
								type="submit"
								className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
								disabled={loading}
							>
								{loading ? (
									<div className="flex items-center space-x-3">
										<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
										<span>Submitting Request...</span>
									</div>
								) : (
									<div className="flex items-center space-x-3">
										<Save className="h-5 w-5" />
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
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
