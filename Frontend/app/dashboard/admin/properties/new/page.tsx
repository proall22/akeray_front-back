"use client";

import { useEffect, useState } from "react";
import {
	ArrowLeft,
	Save,
	Building,
	MapPin,
	DollarSign,
	Users,
	Camera,
	Plus,
	User,
	Mail,
	Phone,
	XCircle,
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
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

export default function NewPropertyPage() {
	const [isLoading, setIsLoading] = useState(false);
	const [formData, setFormData] = useState({
		name: "",
		address: "",
		city: "",
		area: "",
		type: "apartment",
		totalUnits: "",
		bedrooms: "",
		bathrooms: "",
		squareMeters: "",
		yearBuilt: "",
		leaseTerm: "",
		description: "",
		pricePerUnit: "",
		deposit: "",
		featured: false,
		status: "active",
		payForFeatured: false,
		featuredDuration: "30",
		amenities: [] as string[],
		ownerName: "",
		ownerEmail: "",
		ownerPhone: "",
		ownerId: "",
		images: [] as File[],
		googleMapLink: "",
	});
	const [imageFiles, setImageFiles] = useState<File[]>([]);
	const [imgError, setImgError] = useState("");
	const [ownerSuggestions, setOwnerSuggestions] = useState<any[]>([]);
	const [ownerQuery, setOwnerQuery] = useState("");
	const [ownerLoading, setOwnerLoading] = useState(false);
	const router = useRouter();
	const { toast } = useToast();

	const amenitiesList = [
		"24/7 Security",
		"Parking Space",
		"Elevator Access",
		"Backup Generator",
		"Water Tank",
		"Internet Ready",
		"Balcony",
		"Modern Kitchen",
		"Air Conditioning",
		"Swimming Pool",
		"Gym/Fitness Center",
		"Garden/Green Space",
	];

	useEffect(() => {
		if (!ownerQuery || ownerQuery.length < 2) {
			setOwnerSuggestions([]);
			return;
		}
		setOwnerLoading(true);
		api
			.get(`/admin/owners?search=${encodeURIComponent(ownerQuery)}`)
			.then((res) =>
				setOwnerSuggestions(Array.isArray(res.data) ? res.data : [])
			)
			.catch(() => setOwnerSuggestions([]))
			.finally(() => setOwnerLoading(false));
	}, [ownerQuery]);

	// On manual edit to owner name/email, clear ownerId to force selecting from dropdown
	const handleOwnerInput = (field: string, value: string) => {
		setFormData((prev) => ({
			...prev,
			[field]: value,
			ownerId:
				field === "ownerName" || field === "ownerEmail" ? "" : prev.ownerId,
		}));
		if (field === "ownerName" || field === "ownerEmail") setOwnerQuery(value);
	};
	const handleOwnerSelect = (owner: any) => {
		setFormData((prev) => ({
			...prev,
			ownerName: `${owner.firstname ?? ""} ${owner.lastname ?? ""}`.trim(),
			ownerEmail: owner.email,
			ownerPhone: owner.phone || "",
			ownerId: owner.id,
		}));
		setOwnerSuggestions([]);
		setOwnerQuery("");
	};
	const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
		const files = e.target.files ? Array.from(e.target.files) : [];
		if (files.length + imageFiles.length > 10) {
			setImgError("Maximum 10 images allowed");
			return;
		}
		for (const file of files) {
			if (!file.type.startsWith("image/")) {
				setImgError(`File ${file.name} is not a valid image format`);
				return;
			}
			if (file.size > 5 * 1024 * 1024) {
				setImgError(`Image ${file.name} exceeds 5MB limit`);
				return;
			}
		}
		setImageFiles((prev) => [...prev, ...files]);
		setImgError("");
	};
	const handleRemoveImage = (idx: number) => {
		setImageFiles((prev) => prev.filter((_, i) => i !== idx));
	};
	const handleInputChange = (field: string, value: string) => {
		setFormData((prev) => ({ ...prev, [field]: value }));
	};
	const handleAmenityChange = (amenity: string, checked: boolean) => {
		setFormData((prev) => ({
			...prev,
			amenities: checked
				? [...prev.amenities, amenity]
				: prev.amenities.filter((a) => a !== amenity),
		}));
	};
	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);
		setImgError("");
		try {
			// Validate fields as needed (names, ownerId, images count, etc)
			if (!formData.ownerId)
				throw new Error("Please select an owner from suggestions.");
			if (
				!formData.name.trim() ||
				!formData.type ||
				!formData.address.trim() ||
				!formData.pricePerUnit.trim()
			) {
				setImgError("Please fill in all required fields");
				setIsLoading(false);
				return;
			}
			if (imageFiles.length === 0) {
				setImgError("Please upload at least one property image");
				setIsLoading(false);
				return;
			}
			if (parseFloat(formData.pricePerUnit) <= 0) {
				setImgError("Price per unit must be greater than 0");
				setIsLoading(false);
				return;
			}
			const data = new FormData();
			data.append("name", formData.name.trim());
			data.append("description", formData.description.trim());
			data.append("type", formData.type);
			data.append("address", formData.address.trim());
			data.append("city", formData.city.trim());
			data.append("area", formData.area.trim());
			if (formData.yearBuilt) data.append("yearBuilt", formData.yearBuilt);
			if (formData.googleMapLink)
				data.append("googleMapLink", formData.googleMapLink.trim());
			if (formData.squareMeters)
				data.append("squareMeters", String(Number(formData.squareMeters)));
			data.append("totalUnits", String(Number(formData.totalUnits)));
			data.append("pricePerUnit", String(Number(formData.pricePerUnit)));
			data.append("bedrooms", String(Number(formData.bedrooms)));
			data.append("bathrooms", String(Number(formData.bathrooms)));
			data.append("leaseTerm", formData.leaseTerm);
			data.append("deposit", String(Number(formData.deposit)));
			data.append("status", formData.status);
			data.append("ownerId", String(Number(formData.ownerId)));
			formData.amenities.forEach((a) => data.append("amenities", a));
			imageFiles.forEach((img) => data.append("images", img));
			await api.post("/properties", data, {
				headers: { "Content-Type": "multipart/form-data" },
			});
			toast({
				title: "Property created successfully",
				description: `${formData.name} has been added to the system`,
				variant: "default",
			});
			router.push("/dashboard/admin/properties");
		} catch (err: any) {
			setImgError(
				err.response?.data?.message ||
					err.message ||
					"Failed to create property"
			);
		} finally {
			setIsLoading(false);
		}
	};

	return (
		<DashboardLayout
			userRole="admin"
			userName="Admin"
			userEmail="admin@apms.et"
		>
			<form
				onSubmit={handleSubmit}
				className="space-y-8 px-4 sm:px-6 lg:px-16 py-8"
				encType="multipart/form-data"
			>
				<div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
					<div className="space-y-6 bg-white/80 p-6 rounded-xl shadow-md">
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<Building className="h-5 w-5 text-emerald-600" />
									<span>Property Details</span>
								</CardTitle>
								<CardDescription>Basic information required</CardDescription>
							</CardHeader>
							<CardContent className="space-y-5">
								<Label>Name *</Label>
								<Input
									value={formData.name}
									onChange={(e) => handleInputChange("name", e.target.value)}
									required
								/>
								<Label>Address *</Label>
								<Input
									value={formData.address}
									onChange={(e) => handleInputChange("address", e.target.value)}
									required
								/>
								<div className="grid grid-cols-2 gap-4">
									<div>
										<Label>City *</Label>
										<Input
											value={formData.city}
											onChange={(e) =>
												handleInputChange("city", e.target.value)
											}
											required
										/>
									</div>
									<div>
										<Label>Area *</Label>
										<Input
											value={formData.area}
											onChange={(e) =>
												handleInputChange("area", e.target.value)
											}
											required
										/>
									</div>
								</div>
								<Label>Type *</Label>
								<Select
									value={formData.type}
									onValueChange={(v) => handleInputChange("type", v)}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select type" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="apartment">Apartment</SelectItem>
										<SelectItem value="house">House</SelectItem>
										<SelectItem value="commercial">Commercial</SelectItem>
										<SelectItem value="office">Office</SelectItem>
									</SelectContent>
								</Select>
								<Label>Total Units *</Label>
								<Input
									type="number"
									value={formData.totalUnits}
									onChange={(e) =>
										handleInputChange("totalUnits", e.target.value)
									}
									required
								/>
								<div className="grid grid-cols-3 gap-4">
									<div>
										<Label>Bedrooms *</Label>
										<Input
											type="number"
											value={formData.bedrooms}
											onChange={(e) =>
												handleInputChange("bedrooms", e.target.value)
											}
											required
										/>
									</div>
									<div>
										<Label>Bathrooms *</Label>
										<Input
											type="number"
											value={formData.bathrooms}
											onChange={(e) =>
												handleInputChange("bathrooms", e.target.value)
											}
											required
										/>
									</div>
									<div>
										<Label>m2 *</Label>
										<Input
											type="number"
											value={formData.squareMeters}
											onChange={(e) =>
												handleInputChange("squareMeters", e.target.value)
											}
											required
										/>
									</div>
								</div>
								<Label>Lease Term *</Label>
								<Input
									value={formData.leaseTerm}
									onChange={(e) =>
										handleInputChange("leaseTerm", e.target.value)
									}
									required
								/>
								<Label>Description</Label>
								<Textarea
									value={formData.description}
									onChange={(e) =>
										handleInputChange("description", e.target.value)
									}
									rows={3}
								/>
							</CardContent>
						</Card>
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<DollarSign className="h-5 w-5 text-purple-600" />
									<span>Financial Information</span>
								</CardTitle>
								<CardDescription>Rent and deposit details</CardDescription>
							</CardHeader>
							<CardContent className="space-y-4">
								<Label>Monthly Rent *</Label>
								<Input
									value={formData.pricePerUnit}
									onChange={(e) =>
										handleInputChange("pricePerUnit", e.target.value)
									}
									required
								/>
								<Label>Deposit *</Label>
								<Input
									value={formData.deposit}
									onChange={(e) => handleInputChange("deposit", e.target.value)}
									required
								/>
							</CardContent>
						</Card>
					</div>
					<div className="space-y-6">
						{/* Owner Info */}
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<Users className="h-5 w-5 text-blue-600" />
									<span>Owner Information</span>
								</CardTitle>
							</CardHeader>
							<CardContent className="space-y-2 relative pb-8">
								<Label>Owner Name *</Label>
								<Input
									value={formData.ownerName}
									onChange={(e) =>
										handleOwnerInput("ownerName", e.target.value)
									}
									required
									disabled={!!formData.ownerId}
								/>
								{ownerSuggestions.length > 0 && (
									<div className="absolute left-0 right-0 z-10 bg-white border shadow rounded mt-1">
										{ownerSuggestions.map((o, idx) => (
											<div
												key={o.id}
												className="px-4 py-2 hover:bg-emerald-50 cursor-pointer flex items-center"
												onClick={() => handleOwnerSelect(o)}
											>
												<User className="h-4 w-4 mr-2" />
												<span className="font-medium">
													{`${o.firstname ?? ""} ${o.lastname ?? ""}`.trim()}
												</span>
												<span className="ml-2 text-xs text-gray-500">
													{o.email}
												</span>
											</div>
										))}
									</div>
								)}
								<Label>Email *</Label>
								<Input
									value={formData.ownerEmail}
									onChange={(e) =>
										handleOwnerInput("ownerEmail", e.target.value)
									}
									required
									disabled={!!formData.ownerId}
								/>
								<Label>Phone *</Label>
								<Input
									value={formData.ownerPhone}
									onChange={(e) =>
										handleInputChange("ownerPhone", e.target.value)
									}
									required
									disabled={!!formData.ownerId}
								/>
								{!!formData.ownerId && (
									<Button
										type="button"
										variant="outline"
										className="mt-2"
										onClick={() =>
											setFormData((prev) => ({
												...prev,
												ownerId: "",
												ownerName: "",
												ownerEmail: "",
												ownerPhone: "",
											}))
										}
									>
										Change Owner
									</Button>
								)}
							</CardContent>
						</Card>
						{/* Amenities field dynamic */}
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<Building className="h-5 w-5 text-orange-600" />
									<span>Amenities</span>
								</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="grid grid-cols-2 gap-3">
									{amenitiesList.map((amenity) => (
										<div key={amenity} className="flex items-center space-x-2">
											<Checkbox
												id={amenity}
												checked={formData.amenities.includes(amenity)}
												onCheckedChange={(checked) =>
													handleAmenityChange(amenity, checked as boolean)
												}
											/>
											<Label
												htmlFor={amenity}
												className="text-sm cursor-pointer"
											>
												{amenity}
											</Label>
										</div>
									))}
								</div>
							</CardContent>
						</Card>
						{/* Property Images */}
						<Card>
							<CardHeader>
								<CardTitle className="flex items-center space-x-2">
									<Camera className="h-5 w-5 text-green-600" />
									<span>Property Images</span>
								</CardTitle>
							</CardHeader>
							<CardContent>
								<div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
									<Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
									<p className="text-gray-600 mb-2">
										Drag images here or click to upload
									</p>
									<input
										type="file"
										accept="image/*"
										multiple
										className="hidden"
										onChange={handleImageUpload}
										style={{ display: "none" }}
										id="property-images"
									/>
									<Button
										variant="outline"
										type="button"
										onClick={() =>
											document.getElementById("property-images")?.click()
										}
									>
										<Plus className="h-4 w-4 mr-2" />
										Add Images
									</Button>
									{imgError && (
										<p className="text-red-600 mt-2 text-sm">{imgError}</p>
									)}
									{imageFiles.length > 0 && (
										<div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
											{imageFiles.map((img, idx) => (
												<div
													key={idx}
													className="relative flex flex-col items-center"
												>
													<img
														src={URL.createObjectURL(img)}
														alt="upload preview"
														className="w-full h-24 object-cover rounded"
													/>
													<button
														type="button"
														className="absolute top-0 right-0 bg-white rounded-full p-1 shadow"
														aria-label="Remove"
														onClick={() => handleRemoveImage(idx)}
													>
														<XCircle className="text-red-400 h-5 w-5" />
													</button>
													<span
														className="block text-xs mt-2 break-all w-28 text-gray-500"
														title={img.name}
													>
														{img.name}
													</span>
												</div>
											))}
										</div>
									)}
								</div>
							</CardContent>
						</Card>
					</div>
				</div>
				<div className="flex justify-end space-x-4 pt-4">
					<Button variant="outline" type="button" asChild>
						<Link href="/dashboard/admin/properties">Cancel</Link>
					</Button>
					<Button
						type="submit"
						className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
						disabled={isLoading}
					>
						{isLoading ? (
							<div className="flex items-center space-x-2">
								<div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
								<span>Adding...</span>
							</div>
						) : (
							<div className="flex items-center space-x-2">
								<Save className="h-4 w-4" />
								<span>Add Property</span>
							</div>
						)}
					</Button>
				</div>
			</form>
		</DashboardLayout>
	);
}
