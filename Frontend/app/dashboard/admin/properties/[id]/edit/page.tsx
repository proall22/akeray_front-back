"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import {
	Building,
	Upload,
	MapPin,
	DollarSign,
	ArrowLeft,
	Save,
	X,
	Camera,
	Trash2,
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
import api from "../../../../../../lib/api";
import { Textarea } from "@/components/ui/textarea";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";

// === Constants & Types ===
const propertyTypes = [
	{ value: "apartment", label: "Apartment", icon: "🏢" },
	{ value: "house", label: "House", icon: "🏠" },
	{ value: "villa", label: "Villa", icon: "🏡" },
	{ value: "shop", label: "Shop", icon: "🏪" },
	{ value: "office", label: "Office", icon: "🏢" },
	{ value: "warehouse", label: "Warehouse", icon: "🏭" },
] as const;
type PropertyType = (typeof propertyTypes)[number]["value"];

const amenitiesList = [
	"24/7 Security",
	"Parking Space",
	"WiFi Ready",
	"Backup Generator",
	"Water Tank",
	"Elevator",
	"Garden/Yard",
	"Swimming Pool",
	"Gym/Fitness Center",
	"Balcony/Terrace",
	"Air Conditioning",
	"Fully Furnished",
	"Modern Kitchen",
	"Laundry Room",
	"Storage Space",
	"CCTV Surveillance",
] as const;
type Amenity = (typeof amenitiesList)[number];

interface Property {
	name: string;
	description: string;
	type: PropertyType;
	address: string;
	city: string;
	area: string;
	googleMapLink?: string;
	totalUnits: number;
	pricePerUnit: number | string;
	bedrooms: number;
	bathrooms: number;
	squareMeters?: number | string;
	status: string;
	featured: boolean;
	amenities: Amenity[];
	images: string[];
}

interface PropertyFormData {
	name: string;
	description: string;
	type: PropertyType;
	address: string;
	city: string;
	area: string;
	googleMapLink?: string;
	totalUnits: number;
	pricePerUnit: string;
	bedrooms: number;
	bathrooms: number;
	squareMeters?: string;
	status: string;
	featured: boolean;
	amenities: Amenity[];
	existingImages: string[];
	newImages: File[];
	imagesToRemove: string[];
}

// === Edit Property Component ===
export default function EditPropertyPage() {
	const router = useRouter();
	const { toast } = useToast();
	const params = useParams();
	const id = params?.id;
	const ownerId = params?.ownerId;

	const [formData, setFormData] = useState<PropertyFormData>({
		name: "",
		description: "",
		type: propertyTypes[0].value,
		address: "",
		city: "",
		area: "",
		googleMapLink: "",
		totalUnits: 0,
		pricePerUnit: "",
		bedrooms: 0,
		bathrooms: 0,
		squareMeters: "",
		status: "active",
		featured: false,
		amenities: [],
		existingImages: [],
		newImages: [],
		imagesToRemove: [],
	});
	const [isLoading, setIsLoading] = useState(false);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);

	useEffect(() => {
		async function fetchProperty() {
			if (!id) return;

			try {
				setIsLoading(true);
				setError(null);

				const res = await api.get<Property>(`/owner/properties/${id}`);

				const prop = res.data;
				setFormData({
					name: prop.name,
					description: prop.description,
					type: prop.type,
					address: prop.address,
					city: prop.city,
					area: prop.area,
					googleMapLink: prop.googleMapLink,
					totalUnits: prop.totalUnits,
					pricePerUnit: prop.pricePerUnit?.toString() ?? "",
					bedrooms: prop.bedrooms,
					bathrooms: prop.bathrooms,
					squareMeters: prop.squareMeters?.toString() ?? "",
					status: prop.status,
					featured: prop.featured,
					amenities: prop.amenities,
					existingImages: prop.images ?? [],
					newImages: [],
					imagesToRemove: [],
				});
			} catch (err: any) {
				setError(err.response?.data?.message || "Failed to fetch property");
			} finally {
				setIsLoading(false);
			}
		}

		fetchProperty();
	}, [id]);

	function toggleAmenity(amenity: Amenity) {
		setFormData((prev) => ({
			...prev,
			amenities: prev.amenities.includes(amenity)
				? prev.amenities.filter((a) => a !== amenity)
				: [...prev.amenities, amenity],
		}));
	}

	function removeNewImage(index: number) {
		setFormData((prev) => {
			const newImgs = [...prev.newImages];
			newImgs.splice(index, 1);
			return { ...prev, newImages: newImgs };
		});
	}

	const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		if (!e.target.files) return;

		const files = Array.from(e.target.files);
		setFormData((prev) => ({
			...prev,
			newImages: [...prev.newImages, ...files],
		}));
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setError("");

		try {
			const token = localStorage.getItem("accessToken");
			if (!token) throw new Error("Authentication token not found");

			const data = new FormData();
			data.append("name", formData.name.trim());
			data.append("description", formData.description.trim());
			data.append("type", formData.type);
			data.append("address", formData.address.trim());
			data.append("city", formData.city.trim());
			data.append("area", formData.area.trim());

			if (formData.googleMapLink)
				data.append("googleMapLink", formData.googleMapLink.trim());
			data.append("totalUnits", formData.totalUnits.toString());
			data.append("pricePerUnit", formData.pricePerUnit.trim());
			data.append("bedrooms", formData.bedrooms.toString());
			data.append("bathrooms", formData.bathrooms.toString());
			if (formData.squareMeters)
				data.append("squareMeters", formData.squareMeters.trim());

			data.append("status", formData.status.trim());
			data.append("featured", formData.featured ? "true" : "false");
			data.append("amenities", JSON.stringify(formData.amenities));
			data.append("imagesToRemove", JSON.stringify(formData.imagesToRemove));
			data.append("existingImages", JSON.stringify(formData.existingImages));

			formData.newImages.forEach((f) => data.append("images", f));

			await axios.put(`http://localhost:5000/properties/${id}`, data, {
				headers: {
					Authorization: `Bearer ${token}`,
					"Content-Type": "multipart/form-data",
				},
			});

			toast({
				title: "Success",
				description: "Property updated successfully.",
			});
			router.push(`/dashboard/admin/properties`);
		} catch (err: any) {
			console.error("Submit error:", err);
			setError(err.response?.data?.message || err.message || "Update failed");
		} finally {
			setIsLoading(false);
		}
	};

	if (isLoading) {
		return (
			<div className="flex flex-col justify-center items-center h-64 space-y-4">
				<div className="w-7 h-7 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
				<p className="text-gray-600 text-sm font-medium">Loading...</p>
			</div>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
					<div className="flex items-center space-x-4">
						<Button
							variant="outline"
							asChild
							className="border-gray-300 hover:bg-gray-100 transition-colors duration-200"
						>
							<Link
								href={`/dashboard/admin/properties`}
								className="flex items-center"
							>
								<ArrowLeft className="h-4 w-4 mr-2" />
								Back to Property Details
							</Link>
						</Button>
					</div>
					<div>
						<h1 className="text-xl font-semibold text-gray-900">
							Edit Property
						</h1>
						<p className="text-xs text-gray-600">
							Update your property information and settings
						</p>
					</div>
				</div>

				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
						{/* Main Form */}
						<div className="lg:col-span-2 space-y-4">
							{/* Basic Information */}
							<Card className="border border-gray-200 rounded-lg p-4">
								<CardHeader className="p-4">
									<CardTitle className="text-lg font-semibold text-gray-900">
										Property Information
									</CardTitle>
									<CardDescription className="text-xs text-gray-500">
										Update essential property details
									</CardDescription>
								</CardHeader>
								<CardContent className="p-4 space-y-4">
									{error && (
										<Alert variant="destructive">
											<AlertDescription className="text-xs">
												{error}
											</AlertDescription>
										</Alert>
									)}

									<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
										<div className="space-y-2">
											<Label
												htmlFor="name"
												className="text-sm font-medium text-gray-700"
											>
												Property Name *
											</Label>
											<Input
												id="name"
												placeholder="e.g., Bole Modern Apartments"
												className="h-10 rounded-lg border border-gray-200 focus:border-gray-400 text-sm"
												value={formData.name}
												onChange={(e) =>
													setFormData({ ...formData, name: e.target.value })
												}
												required
											/>
										</div>

										<div className="space-y-2">
											<Label
												htmlFor="type"
												className="text-sm font-medium text-gray-700"
											>
												Property Type *
											</Label>
											<Select
												value={formData.type}
												onValueChange={(value) =>
													setFormData({
														...formData,
														type: value as PropertyType,
													})
												}
											>
												<SelectTrigger className="h-10 rounded-lg border border-gray-200 focus:border-gray-400 text-sm">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													{propertyTypes.map((type) => (
														<SelectItem
															key={type.value}
															value={type.value}
															className="text-sm"
														>
															<div className="flex items-center space-x-2">
																<span className="text-base">{type.icon}</span>
																<span>{type.label}</span>
															</div>
														</SelectItem>
													))}
												</SelectContent>
											</Select>
										</div>
									</div>

									<div className="space-y-2">
										<Label
											htmlFor="description"
											className="text-sm font-medium text-gray-700"
										>
											Property Description *
										</Label>
										<Textarea
											id="description"
											placeholder="Describe your property features..."
											className="min-h-24 rounded-lg border border-gray-200 focus:border-gray-400 text-sm"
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
												htmlFor="pricePerUnit"
												className="text-sm font-medium text-gray-700"
											>
												Rent per Unit (ETB/month) *
											</Label>
											<div className="relative">
												<DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
												<Input
													id="pricePerUnit"
													type="number"
													placeholder="25000"
													className="pl-10 h-10 rounded-lg border border-gray-200 focus:border-gray-400 text-sm"
													value={formData.pricePerUnit}
													onChange={(e) =>
														setFormData({
															...formData,
															pricePerUnit: e.target.value,
														})
													}
													required
												/>
											</div>
										</div>

										<div className="space-y-2">
											<Label
												htmlFor="status"
												className="text-sm font-medium text-gray-700"
											>
												Property Status
											</Label>
											<Select
												value={formData.status}
												onValueChange={(value) =>
													setFormData({ ...formData, status: value })
												}
											>
												<SelectTrigger className="h-10 rounded-lg border border-gray-200 focus:border-gray-400 text-sm">
													<SelectValue />
												</SelectTrigger>
												<SelectContent>
													<SelectItem value="active" className="text-sm">
														Active
													</SelectItem>
													<SelectItem value="inactive" className="text-sm">
														Inactive
													</SelectItem>
													<SelectItem value="maintenance" className="text-sm">
														Under Maintenance
													</SelectItem>
												</SelectContent>
											</Select>
										</div>
									</div>
								</CardContent>
							</Card>

							{/* Images Management */}
							<Card className="border border-gray-200 rounded-lg p-4">
								<CardHeader className="p-4">
									<CardTitle className="text-lg font-semibold text-gray-900">
										Manage Images
									</CardTitle>
									<CardDescription className="text-xs text-gray-500">
										Update property photos and gallery
									</CardDescription>
								</CardHeader>
								<CardContent className="p-4 space-y-4">
									{/* Existing Images */}
									{formData.existingImages.length > 0 && (
										<div>
											<h4 className="text-sm font-medium text-gray-900 mb-2">
												Current Images
											</h4>
											<div className="grid grid-cols-2 md:grid-cols-3 gap-3">
												{formData.existingImages.map((image, index) => (
													<div key={index} className="relative">
														<img
															src={image}
															alt={`Property ${index + 1}`}
															className="w-full h-24 object-cover rounded-lg border border-gray-200"
														/>
														{index === 0 &&
															!formData.imagesToRemove.includes(image) && (
																<Badge className="absolute top-2 left-2 bg-green-500 text-white text-xs">
																	Main Photo
																</Badge>
															)}
														{formData.imagesToRemove.includes(image) ? (
															<Button
																type="button"
																variant="outline"
																size="sm"
																className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 bg-white border-gray-300 hover:bg-gray-100"
																onClick={() =>
																	setFormData((prev) => ({
																		...prev,
																		imagesToRemove: prev.imagesToRemove.filter(
																			(img) => img !== image
																		),
																	}))
																}
															>
																↶
															</Button>
														) : (
															<Button
																type="button"
																variant="destructive"
																size="sm"
																className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 opacity-0 hover:opacity-100 transition-opacity duration-200"
															>
																<X className="h-3 w-3" />
															</Button>
														)}
													</div>
												))}
											</div>
										</div>
									)}

									{/* Add New Images */}
									<div className="border-2 border-dashed border-gray-300 rounded-lg p-4 text-center hover:border-gray-400 transition-colors duration-200">
										<Camera className="mx-auto h-6 w-6 text-gray-400 mb-2" />
										<div className="space-y-1">
											<p className="text-sm font-medium text-gray-700">
												Add More Images
											</p>
											<p className="text-xs text-gray-500">
												JPG, PNG up to 5MB each
											</p>
											<input
												type="file"
												id="newImages"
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
													document.getElementById("newImages")?.click()
												}
												className="border-gray-300 hover:bg-gray-100 transition-colors duration-200"
											>
												<Upload className="h-4 w-4 mr-2" />
												Choose Images
											</Button>
										</div>
									</div>

									{/* New Images Preview */}
									{formData.newImages.length > 0 && (
										<div>
											<h4 className="text-sm font-medium text-gray-900 mb-2">
												New Images to Add
											</h4>
											<div className="grid grid-cols-2 md:grid-cols-3 gap-3">
												{formData.newImages.map((image, index) => (
													<div key={index} className="relative">
														<img
															src={URL.createObjectURL(image)}
															alt={`New ${index + 1}`}
															className="w-full h-24 object-cover rounded-lg border border-gray-200"
														/>
														<Badge className="absolute top-2 left-2 bg-green-500 text-white text-xs">
															New
														</Badge>
														<Button
															type="button"
															variant="destructive"
															size="sm"
															className="absolute -top-2 -right-2 h-6 w-6 rounded-full p-0 opacity-0 hover:opacity-100 transition-opacity duration-200"
															onClick={() => removeNewImage(index)}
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
						<div className="lg:col-span-1 space-y-4">
							{/* Amenities */}
							<Card className="border border-gray-200 rounded-lg p-4 sticky top-8">
								<CardHeader className="p-4">
									<CardTitle className="text-lg font-semibold text-gray-900">
										Update Amenities
									</CardTitle>
									<CardDescription className="text-xs text-gray-500">
										Modify available amenities
									</CardDescription>
								</CardHeader>
								<CardContent className="p-4">
									<div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto">
										{amenitiesList.map((amenity) => (
											<div
												key={amenity}
												className="flex items-center space-x-2 p-2 rounded-lg hover:bg-gray-50 transition-colors duration-200"
											>
												<Checkbox
													id={amenity}
													checked={formData.amenities.includes(amenity)}
													onCheckedChange={() => toggleAmenity(amenity)}
													className="data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
												/>
												<Label
													htmlFor={amenity}
													className="text-sm cursor-pointer flex-1"
												>
													{amenity}
												</Label>
											</div>
										))}
									</div>

									{formData.amenities.length > 0 && (
										<div className="mt-3 pt-3 border-t border-gray-200">
											<p className="text-sm font-medium text-gray-700 mb-1">
												Selected ({formData.amenities.length}):
											</p>
											<div className="flex flex-wrap gap-1">
												{formData.amenities.map((amenity) => (
													<Badge
														key={amenity}
														className="bg-green-100 text-green-800 text-xs"
													>
														{amenity}
													</Badge>
												))}
											</div>
										</div>
									)}
								</CardContent>
							</Card>

							{/* Property Settings */}
							<Card className="border border-gray-200 rounded-lg p-4">
								<CardHeader className="p-4">
									<CardTitle className="text-lg font-semibold text-gray-900">
										Property Settings
									</CardTitle>
									<CardDescription className="text-xs text-gray-500">
										Update property configurations
									</CardDescription>
								</CardHeader>
								<CardContent className="p-4 space-y-4">
									<div className="flex items-center justify-between p-2 rounded-lg bg-gray-50 border border-gray-200">
										<div className="space-y-1">
											<Label className="text-sm font-medium">
												Featured Listing
											</Label>
											<p className="text-xs text-gray-500">
												Premium placement in search
											</p>
										</div>
										<Checkbox
											checked={formData.featured}
											onCheckedChange={(checked) =>
												setFormData({
													...formData,
													featured: checked as boolean,
												})
											}
											className="data-[state=checked]:bg-green-500 data-[state=checked]:border-green-500"
										/>
									</div>

									<div className="bg-gray-50 p-3 rounded-lg border border-gray-200">
										<h4 className="text-sm font-semibold text-gray-800 mb-1">
											Update Tips
										</h4>
										<ul className="text-xs text-gray-600 space-y-1">
											<li>• Update photos regularly for better engagement</li>
											<li>• Competitive pricing attracts more tenants</li>
											<li>• Accurate amenities improve search results</li>
											<li>• Featured listings get 3x more views</li>
										</ul>
									</div>
								</CardContent>
							</Card>
						</div>
					</div>

					{/* Submit Button */}
					<div className="flex justify-end space-x-4">
						<Button
							type="button"
							variant="outline"
							asChild
							className="border-gray-300 hover:bg-gray-100 transition-colors duration-200"
						>
							<Link href={`/dashboard/owner/properties`}>Cancel</Link>
						</Button>
						<Button
							type="submit"
							className="bg-green-600 text-white hover:bg-green-700 transition-colors duration-200"
							disabled={isLoading}
						>
							{isLoading ? (
								<div className="flex items-center space-x-2">
									<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
									<span className="text-sm">Updating Property...</span>
								</div>
							) : (
								<div className="flex items-center space-x-2">
									<Save className="h-4 w-4" />
									<span className="text-sm">Update Property</span>
								</div>
							)}
						</Button>
					</div>
				</form>
			</div>
		</DashboardLayout>
	);
}
