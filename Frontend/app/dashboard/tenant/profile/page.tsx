"use client";

import { useState, useEffect, useRef } from "react";
import {
  User,
  Save,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Camera,
  Edit,
  Home,
  Calendar,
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
import api from "@/lib/api";
import { useToast } from "@/hooks/use-toast";

// Based on your Tenant entity from backend
interface TenantProfile {
  id: number;
  email: string;
  firstname: string | null;
  lastname: string | null;
  phone: string | null;
  idNumber: string | null;
  occupation: string | null;
  city: string | null;
  emergencyContact: string | null;
  emergencyPhone: string | null;
  verified: boolean;
  role: string | null;
  otp: string | null;
  otpExpiresAt: string | null;
  refreshToken: string | null;
  unit: string | null;
  leaseStart: string | null;
  leaseEnd: string | null;
  address: string;
  monthlyRent: number | null;
  deposit: number | null;
  rejectionReason: string | null;
  status: "PENDING" | "APPROVED" | "REJECTED";
  propertyId?: number | null;
  profileImage: string | null;
  bio: string;
  employer: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  joinDate: string;
  lastLogin: string;
  images?: File[];
}

interface Payment {
  // Define fields if needed
  id: number;
  amount: number;
  date: string;
}

interface MaintenanceRequest {
  // Define fields if needed
  id: number;
  description: string;
  status: string;
  createdAt: string;
}

interface RentalInfo {
  activeLeases: number;
  membershipDuration: string;
}

interface TenantStats {
  activeLeases: number;
  totalPayments: number;
  maintenanceRequests: number;
  membershipDuration: string;
}
interface Lease {
  id: string;
  startDate: string;
  endDate: string;
  rentAmount: number;
  status: string;
  propertyName: string;
  unitNumber: string;
}

export default function TenantProfilePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<TenantProfile | null>(null);
  const [leases, setLeases] = useState<Lease[]>([]);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [stats, setStats] = useState<TenantStats>({
    activeLeases: 0,
    totalPayments: 0,
    maintenanceRequests: 0,
    membershipDuration: "",
  });

  const { toast } = useToast();

  useEffect(() => {
    const fetchTenantData = async () => {
      try {
        setIsLoading(true);
        const [profileRes, paymentsRes, maintenanceRes, rentalInfoRes] =
          await Promise.all([
            api.get<TenantProfile>("/tenant/me"),
            api.get<Payment[]>("/tenant/payments"),
            api.get<MaintenanceRequest[]>("/tenant/maintenance"),
            api.get<RentalInfo>("/tenant/rental-info"),
          ]);

        setFormData(profileRes.data);

        setStats({
          activeLeases: rentalInfoRes.data.activeLeases || 0,
          totalPayments: paymentsRes.data.length || 0,
          maintenanceRequests: maintenanceRes.data.length || 0,
          membershipDuration: rentalInfoRes.data.membershipDuration || "Yes",
        });
      } catch (error) {
        toast({
          title: "Failed to Load",
          description: "Unable to load tenant profile or stats",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    fetchTenantData();
  }, [toast]);
  useEffect(() => {
    async function fetchLeases() {
      try {
        setLoading(true);
        setError(null);
        const response = await api.get<Lease[]>("/tenant/leases");
        setLeases(response.data);
        setStats((prev) => ({ ...prev, activeLeases: response.data.length }));
      } catch (err) {
        setError("Failed to fetch leases");
      } finally {
        setLoading(false);
      }
    }
    fetchLeases();
  }, []);
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.[0]) return;
    const file = e.target.files[0];

    // Validate file type
    if (!file.type.startsWith("image/")) {
      toast({
        title: "Invalid file type",
        description: "Only image files are allowed",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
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
        "/tenant/upload-profile-image",
        formPayload,
        {
          headers: { "Content-Type": "multipart/form-data" },
        }
      );

      // If your backend returns a relative path, prepend backend URL
      const imageUrl = response.data.profileImageUrl.startsWith("http")
        ? response.data.profileImageUrl
        : `${process.env.NEXT_PUBLIC_API_URL}${response.data.profileImageUrl}`;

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
    } catch (error) {
      toast({
        title: "Upload Failed",
        description: "Failed to upload profile image",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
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
    setIsLoading(true);
    try {
      await api.patch("/tenant/me", formData);
      setIsEditing(false);
      toast({
        title: "Profile Updated Successfully",
        description: "Your profile information has been updated",
      });
    } catch (error) {
      console.error("Update failed", error);
      toast({
        title: "Update Failed",
        description: "There was a problem updating your profile",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof TenantProfile, value: string) => {
    setFormData((prev) => (prev ? { ...prev, [field]: value } : prev));
  };

  if (isLoading || !formData) {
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

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="animate-in fade-in duration-1000">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
                Tenant Profile
              </h1>
              <p className="text-lg text-gray-600">
                Manage your tenant profile and personal information
              </p>
              <p className="text-sm text-gray-500">
                Keep your profile updated for better rental applications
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

        {/* Tenant Overview */}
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
                      Active Leases
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {leases.length}
                    </p>
                  </div>
                  <div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Home className="h-8 w-8 text-emerald-600" />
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
                      Total Payments
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {stats.totalPayments}
                    </p>
                  </div>
                  <div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Calendar className="h-8 w-8 text-blue-600" />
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
                      Maintenance Requests
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {stats.maintenanceRequests}
                    </p>
                  </div>
                  <div className="p-4 rounded-3xl bg-purple-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <User className="h-8 w-8 text-purple-600" />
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
                      Member For
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {stats.membershipDuration}
                    </p>
                  </div>
                  <div className="p-4 rounded-3xl bg-orange-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Calendar className="h-8 w-8 text-orange-600" />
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
                            formData?.profileImage &&
                            formData.profileImage !== ""
                              ? formData.profileImage
                              : "/placeholder-user.jpg"
                          }
                          alt="User profile image"
                        />
                        <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-blue-500 text-white font-bold text-2xl">
                          {(formData?.firstname?.[0] ?? "") +
                            (formData?.lastname?.[0] ?? "")}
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
                          >
                            <Camera className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="firstname">First Name</Label>
                      <Input
                        id="firstname"
                        value={formData.firstname ?? ""}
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
                      <Label htmlFor="lastname">Last Name</Label>
                      <Input
                        id="lastname"
                        value={formData.lastname ?? ""}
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
                        value={formData.phone ?? ""}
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
                        value={formData.address ?? ""}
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

            {/* Professional Information */}
            <div
              className="animate-in fade-in slide-in-from-right-4 duration-700 delay-1200"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="flex items-center space-x-2">
                    <Briefcase className="h-5 w-5 text-blue-600" />
                    <span>Professional Information</span>
                  </CardTitle>
                  <CardDescription>
                    Your employment and financial details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="occupation">Occupation</Label>
                    <Input
                      id="occupation"
                      value={formData.occupation ?? ""}
                      onChange={(e) =>
                        handleInputChange("occupation", e.target.value)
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
                    <Label htmlFor="employer">Employer</Label>
                    <Input
                      id="employer"
                      value={formData.employer}
                      onChange={(e) =>
                        handleInputChange("employer", e.target.value)
                      }
                      disabled={!isEditing}
                      className={
                        isEditing
                          ? "border-emerald-300 focus:border-emerald-500"
                          : "bg-gray-50"
                      }
                    />
                  </div>

                  <Separator />

                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">
                      Emergency Contact
                    </h4>
                    <div className="space-y-2">
                      <Label htmlFor="emergencyContactName">
                        Emergency Contact Name
                      </Label>
                      <Input
                        id="emergencyContactName"
                        value={formData.emergencyContactName}
                        onChange={(e) =>
                          handleInputChange(
                            "emergencyContactName",
                            e.target.value
                          )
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
                        <Label htmlFor="emergencyContactPhone">
                          Emergency Phone
                        </Label>
                        <Input
                          id="emergencyContactPhone"
                          value={formData.emergencyContactPhone}
                          onChange={(e) =>
                            handleInputChange(
                              "emergencyContactPhone",
                              e.target.value
                            )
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
                        <Label htmlFor="emergencyContactRelation">
                          Relationship
                        </Label>
                        <Input
                          id="emergencyContactRelation"
                          value={formData.emergencyContactRelation}
                          onChange={(e) =>
                            handleInputChange(
                              "emergencyContactRelation",
                              e.target.value
                            )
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
                          {new Date(formData.joinDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Last Login:</span>
                        <span className="font-medium">
                          {new Date(formData.lastLogin).toLocaleString()}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Account Status:</span>
                        <Badge className="bg-emerald-100 text-emerald-800">
                          Active
                        </Badge>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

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
