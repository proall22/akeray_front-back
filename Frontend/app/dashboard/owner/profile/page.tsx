"use client";

import { useState,useEffect,useRef } from "react";
import {
	User,
	Save,
	Mail,
	Phone,
	MapPin,
	Building,
	Camera,
	Edit,
	DollarSign,
	TrendingUp,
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
import { Textarea } from "@/components/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/dashboard-layout";
import { useParams } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import axios from 'axios';
import Link from "next/link";
import api from "@/lib/api"; 


interface OwnerProfile {
  id: number;
  firstname: string;
  lastname: string;
  email: string;
  phone: string;
  address: string;
  createdAt:string
  updatedAt:string
  status:string
  city: string;
  bio: string;
  company: string;
  taxId: string;
  joinDate: string;
  lastLogin: string;
  profileImage: string;
  businessSetup: BusinessSetup;
}

interface BusinessSetup {
  businessName: string;
  tinNumber: string;
  businessLicense: string;
  businessAddress: string;
  businessCity: string;
  businessPhone: string;
  businessEmail: string;
  bankName: string;
  bankAccount: string;
  vatRegistered: boolean;
  vatNumber: string;
  invoiceTerms: string;
  lateFeeDays: string;
  lateFeeAmount: string;
  invoiceFooter: string;
}

type OwnerOrBusinessKey = keyof OwnerProfile | keyof BusinessSetup;

export default function OwnerProfilePage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState<OwnerProfile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { toast } = useToast();

useEffect(() => {
  const token = localStorage.getItem("accessToken");
  if (!token) {
    setError("No access token found");
    setIsLoading(false);
    return;
  }

 const fetchData = async () => {
  try {
    setIsLoading(true);
    const ownerRes = await api.get<OwnerProfile>("/owners/profile", {
      headers: { Authorization: `Bearer ${token}` },
    });

    let profileImage = ownerRes.data.profileImage || "";
    const baseUrl = "http://localhost:5000";
    while (profileImage.startsWith(baseUrl + baseUrl)) {
      profileImage = profileImage.replace(baseUrl, "");
    }
    if (profileImage.startsWith(baseUrl)) {
      profileImage = profileImage.replace(baseUrl, "");
    }

    let combinedData: OwnerProfile = {
      ...ownerRes.data,
      profileImage,
      businessSetup: {} as BusinessSetup,
    };

    const businessRes = await api.get<BusinessSetup>("/owner/business-setup", {
      headers: { Authorization: `Bearer ${token}` },
    });

    combinedData = {
      ...combinedData,
      businessSetup: businessRes.data,
    };

    setFormData(combinedData);
    setError(null);
  } catch (err) {
    console.error(err);
    setError("Failed to load profile or business setup");
    setFormData(null);
  } finally {
    setIsLoading(false);
  }
};

  fetchData();
}, []);



 const handleInputChange = (field: OwnerOrBusinessKey, value: string | boolean) => {
  if (!formData) return;

  if (formData.businessSetup && field in formData.businessSetup) {
    setFormData({
      ...formData,
      businessSetup: {
        ...formData.businessSetup,
        [field]: value,
      },
    });
  } else {
    setFormData({
      ...formData,
      [field]: value,
    });
  }
};


const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  if (!e.target.files?.[0]) return;
  const file = e.target.files[0];
  const token = localStorage.getItem("accessToken");

  if (!file.type.startsWith("image/")) {
    toast({
      title: "Invalid file type",
      description: "Only image files are allowed",
      variant: "destructive",
    });
    return;
  }

  if (file.size > 5 * 1024 * 1024) {
    toast({
      title: "File too large",
      description: "Maximum file size is 5MB",
      variant: "destructive",
    });
    return;
  }

  const formPayload = new FormData();
  formPayload.append("profileImage", file);

  try {
    setIsLoading(true);

    const response = await api.post<{ profileImageUrl: string }>(
      "/owners/upload-profile-image",
      formPayload,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      }
    );

    const imageUrl = response.data.profileImageUrl.startsWith("http")
      ? response.data.profileImageUrl
      : `http://localhost:5000${response.data.profileImageUrl}`;

    setFormData((prev) =>
      prev
        ? {
            ...prev,
            profileImage: imageUrl,
          }
        : prev
    );

    toast({
      title: "Avatar Updated",
      description: "Profile image uploaded successfully",
    });
  } catch (error: any) {
    const message = error.response?.data?.message || "Failed to upload profile image";
    toast({
      title: "Upload Failed",
      description: message,
      variant: "destructive",
    });
  } finally {
    setIsLoading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }
};


  const handleButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleImageUpload(e);
  };

const handleSubmit = async (e: React.FormEvent) => {
  e.preventDefault();
  if (!formData) return;
  setIsLoading(true);
  try {
    const token = localStorage.getItem("accessToken");

    let profileImagePath = formData.profileImage;
    try {
      const url = new URL(profileImagePath);
      profileImagePath = url.pathname;
    } catch {
    }

    const payload = {
      ...formData,
      profileImage: profileImagePath,
    };

    await api.patch("/owners/profile", payload, {
      headers: { Authorization: `Bearer ${token}` },
    });
    toast({
      title: "Profile Updated Successfully",
      description: "Your profile information has been updated",
    });
    setIsEditing(false);
  } catch (e) {
    toast({
      title: "Update Failed",
      description: "There was a problem updating your profile",
      variant: "destructive",
    });
  } finally {
    setIsLoading(false);
  }
};


  if (isLoading) {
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

  if (error) {
    return <p className="text-red-500">{error}</p>;
  }

  if (!formData) {
    return null;
  }

  return (
		<DashboardLayout>
			<div className="space-y-8">
				{/* Header */}
				<div className="animate-in fade-in duration-1000">
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
								Property Owner Profile
							</h1>
							<p className="text-lg text-gray-600">
								Manage your property owner profile and business information
							</p>
							<p className="text-sm text-gray-500">
								Keep your profile updated for better tenant relations
							</p>
						</div>
						<Button
							onClick={() => setIsEditing(!isEditing)}
							className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
						>
							<Edit className="h-4 w-4 mr-2" />
							{isEditing ? "Cancel Edit" : "Edit Profile"}
						</Button>
					</div>
				</div>

				{/* Portfolio Overview */}
				<div className="grid grid-cols-1 md:grid-cols-4 gap-6">
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Properties
										</p>
										{/* <p className="text-3xl font-bold text-gray-900">
											{portfolioStats.totalProperties}
										</p> */}
									</div>
									<div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<Building className="h-8 w-8 text-emerald-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Total Units
										</p>
										{/* <p className="text-3xl font-bold text-gray-900">
											{portfolioStats.totalUnits}
										</p> */}
									</div>
									<div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<User className="h-8 w-8 text-blue-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-600"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-purple-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Occupancy
										</p>
										{/* <p className="text-3xl font-bold text-gray-900">
											{portfolioStats.occupancyRate}%
										</p> */}
									</div>
									<div className="p-4 rounded-3xl bg-purple-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<TrendingUp className="h-8 w-8 text-purple-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
					<div
						className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750"
						style={{ animationFillMode: "forwards" }}
					>
						<Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-orange-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
							<CardContent className="p-6">
								<div className="flex items-center justify-between">
									<div className="space-y-3">
										<p className="text-sm font-semibold text-gray-600">
											Monthly Revenue
										</p>
										{/* <p className="text-3xl font-bold text-gray-900">
											{(portfolioStats.monthlyRevenue / 1000).toFixed(0)}K
										</p> */}
									</div>
									<div className="p-4 rounded-3xl bg-orange-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
										<DollarSign className="h-8 w-8 text-orange-600" />
									</div>
								</div>
							</CardContent>
						</Card>
					</div>
				</div>

				<form onSubmit={handleSubmit}>
					<div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
						{/* Personal Information */}
						<div
							className="animate-in fade-in slide-in-from-left-4 duration-700 delay-900"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2">
										<User className="h-5 w-5 text-emerald-600" />
										<span>Personal Information</span>
									</CardTitle>
									<CardDescription>
										Your personal details and contact information
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-4">
									<div className="flex justify-center mb-6">
<div className="relative">
  <Avatar className="h-24 w-24 ring-4 ring-emerald-200">
    <AvatarImage
      src={
  formData?.profileImage && formData.profileImage.trim() !== ""
    ? `http://localhost:5000${formData.profileImage}`  
    : "/placeholder-user.jpg"
}

      alt="User profile image"
    />
    <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-blue-500 text-white font-bold text-2xl">
      {(formData?.firstname?.[0] ?? "") + (formData?.lastname?.[0] ?? "")}
    </AvatarFallback>
  </Avatar>

  {isEditing && (
    <>
      <input
        type="file"
        accept="image/*"
        className="hidden"
        ref={fileInputRef}
        onChange={handleFileChange}
      />
      <Button
        type="button"
        size="sm"
        className="absolute -bottom-2 -right-2 rounded-full h-8 w-8 p-0"
        onClick={handleButtonClick}
        aria-label="Upload profile image"
        title="Upload profile image"
      >
        <Camera className="h-4 w-4" />
      </Button>
    </>
  )}
 </div>


									</div>

									<div className="grid grid-cols-2 gap-4">
										<div className="space-y-2">
											<Label htmlFor="firstName">First Name</Label>
											<Input
												id="firstName"
												value={formData.firstname}
												onChange={(e) =>
													handleInputChange("firstname", e.target.value)
												}
												disabled={!isEditing}
												className={
													isEditing
														? "border-emerald-300 focus:border-emerald-500"
														: "bg-gray-50"
												}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="lastName">Last Name</Label>
											<Input
												id="lastName"
												value={formData.lastname}
												onChange={(e) =>
													handleInputChange("lastname", e.target.value)
												}
												disabled={!isEditing}
												className={
													isEditing
														? "border-emerald-300 focus:border-emerald-500"
														: "bg-gray-50"
												}
											/>
										</div>
									</div>

									<div className="space-y-2">
										<Label htmlFor="email">Email Address</Label>
										<div className="relative">
											<Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
											<Input
												id="email"
												type="email"
												className={`pl-10 ${
													isEditing
														? "border-emerald-300 focus:border-emerald-500"
														: "bg-gray-50"
												}`}
												value={formData.email}
												onChange={(e) =>
													handleInputChange("email", e.target.value)
												}
												disabled={!isEditing}
											/>
										</div>
									</div>

									<div className="space-y-2">
										<Label htmlFor="phone">Phone Number</Label>
										<div className="relative">
											<Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
											<Input
												id="phone"
												className={`pl-10 ${
													isEditing
														? "border-emerald-300 focus:border-emerald-500"
														: "bg-gray-50"
												}`}
												value={formData.phone}
												onChange={(e) =>
													handleInputChange("phone", e.target.value)
												}
												disabled={!isEditing}
											/>
										</div>
									</div>

									<div className="space-y-2">
										<Label htmlFor="address">Address</Label>
										<div className="relative">
											<MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
											<Input
												id="address"
												className={`pl-10 ${
													isEditing
														? "border-emerald-300 focus:border-emerald-500"
														: "bg-gray-50"
												}`}
												value={formData.address}
												onChange={(e) =>
													handleInputChange("address", e.target.value)
												}
												disabled={!isEditing}
											/>
										</div>
									</div>

									<div className="space-y-2">
										<Label htmlFor="bio">Bio</Label>
										<Textarea
											id="bio"
											value={formData.bio}
											onChange={(e) => handleInputChange("bio", e.target.value)}
											disabled={!isEditing}
											className={
												isEditing
													? "border-emerald-300 focus:border-emerald-500"
													: "bg-gray-50"
											}
											rows={3}
										/>
									</div>
								</CardContent>
							</Card>
						</div>

						{/* Business Information */}
						<div
							className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1200"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
								<CardHeader>
									<CardTitle className="flex items-center space-x-2">
										<Building className="h-5 w-5 text-blue-600" />
										<span>Business Information</span>
									</CardTitle>
									<CardDescription>
										Your business details and financial information
									</CardDescription>
								</CardHeader>
								<CardContent className="space-y-4">
									<div className="space-y-2">
										<Label htmlFor="businessName">Business Name</Label>
										<Input
  id="businessName"
  value={formData.businessSetup?.businessName ?? ''}
  onChange={(e) => 
    setFormData(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        businessSetup: {
          ...prev.businessSetup,
          businessName: e.target.value,
        }
      };
    })
  }
  disabled={!isEditing}
/>

									</div>

									<div className="grid grid-cols-2 gap-4">
										<div className="space-y-2">
  <Label htmlFor="tinNumber">TIN Number</Label>
  <Input
    id="tinNumber"
    value={formData.businessSetup?.tinNumber || "0012345678"}
    onChange={(e) =>
      handleInputChange("tinNumber", e.target.value)
    }
    disabled={!isEditing}
    className={
      isEditing
        ? "border-emerald-300 focus:border-emerald-500"
        : "bg-gray-50"
    }
    maxLength={10}
  />
</div>
<div className="space-y-2">
  <Label htmlFor="vatNumber">VAT Number</Label>
  <Input
    id="vatNumber"
    value={formData.businessSetup?.vatNumber || "VAT-123456789"}
    onChange={(e) =>
      handleInputChange("vatNumber", e.target.value)
    }
    disabled={!isEditing}
    className={
      isEditing
        ? "border-emerald-300 focus:border-emerald-500"
        : "bg-gray-50"
    }
  />
</div>

									</div>

									<div className="space-y-2">
										<Label htmlFor="company">Company Name</Label>
										<Input
											id="company"
											value={formData.company}
											onChange={(e) =>
												handleInputChange("company", e.target.value)
											}
											disabled={!isEditing}
											className={
												isEditing
													? "border-emerald-300 focus:border-emerald-500"
													: "bg-gray-50"
											}
										/>
									</div>

									<div className="grid grid-cols-2 gap-4">
										<div className="space-y-2">
											<Label htmlFor="businessLicense">Business License</Label>
											<Input
												id="businessLicense"
												value={formData.businessSetup?.businessLicense}
												onChange={(e) =>
													handleInputChange("businessLicense", e.target.value)
												}
												disabled={!isEditing}
												className={
													isEditing
														? "border-emerald-300 focus:border-emerald-500"
														: "bg-gray-50"
												}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="taxId">Tax ID</Label>
											<Input
												id="taxId"
												value={formData.taxId}
												onChange={(e) =>
													handleInputChange("taxId", e.target.value)
												}
												disabled={!isEditing}
												className={
													isEditing
														? "border-emerald-300 focus:border-emerald-500"
														: "bg-gray-50"
												}
											/>
										</div>
									</div>

									<Separator />

									<div className="space-y-4">
										<h4 className="font-semibold text-gray-900">
											Banking Information
										</h4>
										<div className="space-y-2">
											<Label htmlFor="bankName">Bank Name</Label>
											<Input
												id="bankName"
												value={formData.businessSetup?.bankName}
												onChange={(e) =>
													handleInputChange("bankName", e.target.value)
												}
												disabled={!isEditing}
												className={
													isEditing
														? "border-emerald-300 focus:border-emerald-500"
														: "bg-gray-50"
												}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="bankAccount">Account Number</Label>
											<Input
												id="bankAccount"
												value={formData.businessSetup?.bankAccount}
												onChange={(e) =>
													handleInputChange("bankAccount", e.target.value)
												}
												disabled={!isEditing}
												className={
													isEditing
														? "border-emerald-300 focus:border-emerald-500"
														: "bg-gray-50"
												}
											/>
										</div>
									</div>

									<Separator />

									<div className="space-y-3">
										<h4 className="font-semibold text-gray-900">
											Account Information
										</h4>
										<div className="space-y-2 text-sm">
											<div className="flex justify-between">
												<span className="text-gray-600">Member Since:</span>
												<span className="font-medium">
													{new Date(formData.createdAt).toLocaleDateString()}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-600">Last Login:</span>
												<span className="font-medium">
													{new Date(formData.updatedAt).toLocaleString()}
												</span>
											</div>
											<div className="flex justify-between">
												<span className="text-gray-600">Account Status:</span>
												<Badge className="bg-emerald-100 text-emerald-800">
														{formData.status}
												</Badge>
											</div>
										</div>
									</div>
								</CardContent>
							</Card>
						</div>
					</div>

					{/* Business Setup Link */}
					{isEditing && (
						<div
							className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1400"
							style={{ animationFillMode: "forwards" }}
						>
							<Card className="shadow-xl border-0 bg-gradient-to-r from-yellow-50 to-orange-50 backdrop-blur-sm">
								<CardContent className="p-6">
									<div className="flex items-center justify-between">
										<div>
											<h3 className="font-semibold text-orange-800 mb-2">
												Complete Business Setup
											</h3>
											<p className="text-orange-700 text-sm">
												Set up your complete business details for invoice
												generation
											</p>
										</div>
										<Button
											asChild
											variant="outline"
											className="border-orange-300 hover:bg-orange-50"
										>
											<Link href="/dashboard/owner/business-setup">
												Setup Business Details
											</Link>
										</Button>
									</div>
								</CardContent>
							</Card>
						</div>
					)}

					{/* Save Button */}
					{isEditing && (
						<div
							className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-1500"
							style={{ animationFillMode: "forwards" }}
						>
							<div className="flex justify-end space-x-4 mt-8">
								<Button
									type="button"
									variant="outline"
									onClick={() => setIsEditing(false)}
									className="border-gray-300 hover:bg-gray-50"
								>
									Cancel
								</Button>
								<Button
									type="submit"
									className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
									disabled={isLoading}
								>
									{isLoading ? (
										<div className="flex items-center space-x-3">
											<div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
											<span>Saving Changes...</span>
										</div>
									) : (
										<div className="flex items-center space-x-3">
											<Save className="h-5 w-5" />
											<span>Save Changes</span>
										</div>
									)}
								</Button>
							</div>
						</div>
					)}
				</form>
			</div>
		</DashboardLayout>
	);
}
