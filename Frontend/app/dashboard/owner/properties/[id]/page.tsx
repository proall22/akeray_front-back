"use client";

import { useState, useEffect } from "react";
import axios from "axios";
import {
  Building,
  MapPin,
  DollarSign,
  Users,
  Star,
  Plus,
  Calendar,
  ArrowLeft,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit, Trash2, Eye } from "lucide-react";
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogCancel,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import api from "../../../../../lib/api";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { FiEye } from "react-icons/fi";

interface Property {
  id: string;
  type: string;
  status: string;
  featured: boolean;
  images: string[];
  description: string;
  rating: number;
  reviews: number;
  pricePerUnit: number;
  bedrooms: number;
  bathrooms: number;
  squareMeters: number;
  amenities: string[];
  units?: Unit[];
  name: string;
  address: string;
  totalUnits: number;
  occupiedUnits: number;
  monthlyRevenue: number;
}

type ProPropertyDetails = {
  id: number;
  firstname: string;
  address: string;
  totalUnits: number;
  occupiedUnits: number;
  monthlyRevenue: number;
};

type Tenant = {
  id: number;
  firstname: string;
  lastname: string;
  phone: string;
  email: string;
  monthlyRent: number;
  status: string;
  profileImage: string;
  role: string;
  occupation?: string;
};

interface Lease {
  id: number;
  tenant: {
    id: string;
    profileImage?: string;
    firstname?: string;
    lastname?: string;
  };
  property: { id: number; name: string };
  unit: { name: string; id?: number; monthlyRent?: number };
  startDate: string;
  endDate: string;
  rentAmount: number;
  monthlyRent?: number;
}

interface PropertyPerformance {
  property: string;
  revenue: number;
  totalUnits: number;
  occupancy: number;
  units?: Unit[];
  pricePerUnit: number;
  trend: "up" | "down" | "stable";
}

interface Unit {
  id: number;
  status: "occupied" | "vacant" | "maintenance" | string;
  propertyId: number;
  monthlyRent: number;
}

export default function PropertyDetailsPage() {
  const { id } = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const params = useParams();
  const ownerId = params.ownerId;
  const [property, setProperty] = useState<Property | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [leases, setLeases] = useState<Lease[]>([]);
  const [loading, setLoading] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [propertyPerformance, setPropertyPerformance] = useState<
    PropertyPerformance[]
  >([]);
  const [selectedImage, setSelectedImage] = useState<number>(0);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const backendUrl = `${process.env.NEXT_PUBLIC_API_URL}`;

  const occupiedUnitsCount =
    property?.units?.filter((unit: Unit) => unit.status === "occupied")
      .length || 0;

  const occupancyRate = property?.totalUnits
    ? Math.round((occupiedUnitsCount / property.totalUnits) * 100)
    : 0;

  useEffect(() => {
    async function fetchData() {
      if (!id) return;
      try {
        setLoading(true);
        setError(null);

        const [propertyRes, tenantsRes, unitsResp] = await Promise.all([
          api.get<Property>(`/owner/properties/${id}`),
          api.get<Tenant[]>(`/owner/properties/${id}/tenants`),
          api.get<Unit[]>(`/owner/properties/${id}/units`),
        ]);

        console.log("propertyRes.data:", propertyRes.data);
        console.log("tenantsRes.data:", tenantsRes.data);

        setProperty(propertyRes.data);
        setTenants(tenantsRes.data);
      } catch (err: any) {
        setError(err.response?.data?.message || "Failed to load data.");
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [id]);

  useEffect(() => {
    const fetchLeases = async () => {
      try {
        setLoading(true);
        const response = await api.get<Lease[]>("/owner/leases");
        setLeases(response.data);
      } catch (err: any) {
        console.error(err);
        setError(err.response?.data?.message || "Failed to fetch leases");
        setLeases([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLeases();
  }, []);

  const occupiedUnits =
    property?.units?.filter((unit) => unit.status === "occupied") || [];

  const totalMonthlyRent = occupiedUnits.reduce(
    (sum, unit) => sum + (unit.monthlyRent || 0),
    0
  );

  const monthlyRevenue = totalMonthlyRent - (property?.pricePerUnit ?? 0);

  const annualRevenue = totalMonthlyRent * 12;

  let occupancyPercent = 0;

  if (propertyPerformance.length > 0 && property) {
    const propertyName = propertyPerformance[0].property;

    if (property.name === propertyName && Array.isArray(property.units)) {
      const occupiedUnits = property.units.filter(
        (u: Unit) => u.status.toLowerCase() === "occupied"
      ).length;

      occupancyPercent = Math.round(
        (occupiedUnits / property.totalUnits) * 100
      );
    }
  }

  const averageOccupancy = propertyPerformance.length
    ? Math.round(
        propertyPerformance.reduce((sum, p) => sum + p.occupancy, 0) /
          propertyPerformance.length
      )
    : 0;

  const InfoRow = ({
    label,
    value,
  }: {
    label: string;
    value: string | number;
  }) => (
    <div className="flex justify-between border-b pb-1">
      <span className="text-sm text-gray-500">{label}</span>
      <span className="text-sm font-medium text-gray-800">{value}</span>
    </div>
  );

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

  if (!property)
    return (
      <DashboardLayout>
        <p>Property not found.</p>
      </DashboardLayout>
    );

  const totalUnits = property.totalUnits;

  const recentActivities: any[] = [];
  const handleViewTenant = (tenantId: number) => {
    const tenant = tenants.find((t) => t.id === tenantId);
    if (tenant) {
      setSelectedTenant(tenant);
      setIsModalOpen(true);
    }
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedTenant(null);
  };

  const handleDelete = async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      await api.delete(`/owner/properties/${id}`);
      toast({
        title: "Success",
        description: "Property Deleted successfully",
        variant: "default",
      });

      router.push("/dashboard/owner/properties");
    } catch (err: any) {
      setError(err.response?.data?.message || "Failed to delete property");
    } finally {
      setLoading(false);
    }
  };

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
              <Link href={`/dashboard/owner/properties`}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Properties
              </Link>
            </Button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
                {property.name}
              </h1>
              <p className="text-lg text-gray-600 flex items-center">
                <MapPin className="h-5 w-5 mr-2" />
                {property.address}
              </p>
              <div className="flex items-center space-x-4 mt-2">
                <Badge className="bg-emerald-100 text-emerald-800">
                  {property.type}
                </Badge>
                <Badge className="bg-blue-100 text-blue-800">
                  {property.status}
                </Badge>
                {property.featured && (
                  <Badge className="bg-yellow-100 text-yellow-800">
                    ⭐ Featured
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex space-x-3">
              <Button
                asChild
                className="bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
              >
                <Link href={`/dashboard/owner/properties/${id}/units/new`}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Unit
                </Link>
              </Button>
              <Button
                variant="outline"
                asChild
                className="border-emerald-300 hover:bg-emerald-50"
              >
                <Link href={`/dashboard/owner/properties/${id}/edit`}>
                  <Edit className="h-4 w-4 mr-2" />
                  Edit Property
                </Link>
              </Button>
            </div>
          </div>
        </div>

        {/* Property Overview */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Images and Details */}
          <div className="xl:col-span-2 space-y-8">
            {/* Image Gallery */}
            <div
              className="animate-in fade-in slide-in-from-left-4 duration-700 delay-300"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Property Images
                  </CardTitle>
                  <CardDescription>
                    Visual showcase of your property
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Main Image */}
                    <div className="relative">
                      {property.images && property.images.length > 0 ? (
                        <img
                          src={`${backendUrl.replace(/\/$/, "")}${
                            property.images[selectedImage]
                          }`}
                          alt={`Property ${selectedImage + 1}`}
                          className="w-full h-96 object-cover rounded-2xl shadow-lg"
                          loading="lazy"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src =
                              "/default.jpg";
                          }}
                        />
                      ) : (
                        <img
                          src="/default.jpg"
                          alt="Default property"
                          className="w-full h-96 object-cover rounded-2xl shadow-lg"
                        />
                      )}
                      <div className="absolute top-4 left-4">
                        <Badge className="bg-white/90 text-gray-800 font-semibold">
                          {selectedImage + 1} / {property.images?.length || 1}
                        </Badge>
                      </div>
                    </div>

                    {/* Thumbnail Gallery */}
                    {property.images && property.images.length > 0 && (
                      <div className="grid grid-cols-4 gap-3">
                        {property.images.map((image, index) => (
                          <button
                            key={index}
                            onClick={() => setSelectedImage(index)}
                            className={`relative rounded-lg overflow-hidden transition-all duration-300 ${
                              selectedImage === index
                                ? "ring-4 ring-emerald-500 scale-105"
                                : "hover:scale-105 hover:shadow-lg"
                            }`}
                          >
                            <img
                              src={`${backendUrl.replace(/\/$/, "")}${image}`}
                              alt={`Thumbnail ${index + 1}`}
                              className="w-full h-20 object-cover"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).src =
                                  "/default.jpg";
                              }}
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Property Description */}
            <div
              className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Property Description
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 leading-relaxed text-lg">
                    {property.description}
                  </p>

                  <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                      <Building className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-emerald-600">
                        {property.totalUnits}
                      </p>
                      <p className="text-sm text-emerald-700">Total Units</p>
                    </div>
                    <div className="text-center p-4 rounded-xl bg-blue-50 border border-blue-200">
                      <Users className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-blue-600">
                        {occupancyRate}%
                      </p>
                      <p className="text-sm text-blue-700">Occupied</p>
                    </div>
                    <div className="text-center p-4 rounded-xl bg-purple-50 border border-purple-200">
                      <DollarSign className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-purple-600">
                        {totalMonthlyRent.toLocaleString(undefined, {
                          minimumFractionDigits: 1,
                          maximumFractionDigits: 1,
                        })}{" "}
                        ETB
                      </p>

                      <p className="text-sm text-purple-700">
                        Total Monthly Rent
                      </p>
                    </div>
                    <div className="text-center p-4 rounded-xl bg-yellow-50 border border-yellow-200">
                      <Star className="h-8 w-8 text-yellow-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-yellow-600">
                        {property.rating}
                      </p>
                      <p className="text-sm text-yellow-700">
                        {property.reviews} Reviews
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Current Tenants */}
            <div
              className="animate-in fade-in slide-in-from-left-4 duration-700 delay-900"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Current Tenants
                  </CardTitle>
                  <CardDescription>
                    Active tenants in this property
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Tenant Full Name</TableHead>
                        <TableHead>Unit ID</TableHead>
                        <TableHead>Lease Period</TableHead>
                        <TableHead>Monthly Rent</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {Array.isArray(tenants) &&
                        tenants.map((tenant) => {
                          const lease = leases.find(
                            (l) => String(l.tenant.id) === String(tenant.id)
                          );
                          return (
                            <TableRow key={tenant.id}>
                              <TableCell>
                                <div className="flex items-center space-x-2">
                                  <Avatar className="h-8 w-8 border border-gray-300">
                                    <AvatarImage
                                      src={
                                        tenant?.profileImage ||
                                        "/placeholder-user.jpg"
                                      }
                                      alt={`${tenant?.firstname ?? "Unknown"} ${
                                        tenant?.lastname ?? ""
                                      }`.trim()}
                                    />
                                    <AvatarFallback>
                                      {`${tenant?.firstname?.[0] ?? "U"}${
                                        tenant?.lastname?.[0] ?? ""
                                      }`.toUpperCase()}
                                    </AvatarFallback>
                                  </Avatar>
                                  <div>
                                    <div className="font-medium text-gray-900">
                                      {`${
                                        tenant?.firstname?.split(" ")[0] ??
                                        "Unknown"
                                      } ${tenant?.lastname ?? ""}`.trim()}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      Tenant-ID: {tenant?.id ?? "N/A"}
                                    </div>
                                  </div>
                                </div>
                              </TableCell>

                              <TableCell>{lease?.unit?.id ?? "N/A"}</TableCell>

                              <TableCell>
                                {lease?.startDate && lease?.endDate
                                  ? `${new Date(
                                      lease.startDate
                                    ).toLocaleDateString()} - ${new Date(
                                      lease.endDate
                                    ).toLocaleDateString()}`
                                  : "N/A"}
                              </TableCell>

                              <TableCell>
                                {lease?.rentAmount ?? "N/A"}
                              </TableCell>

                              <TableCell>
                                {tenant.status || "Approved"}
                              </TableCell>

                              <TableCell className="text-right">
                                <button
                                  onClick={() => handleViewTenant(tenant.id)}
                                  className="text-blue-600 hover:text-blue-800"
                                  aria-label={`View details for ${tenant.firstname}`}
                                >
                                  <FiEye size={20} />
                                </button>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </div>

            {isModalOpen && selectedTenant && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
                <div className="bg-white w-full max-w-md rounded-lg shadow-lg relative">
                  {/* Gradient Header */}
                  <div className="bg-gradient-to-r from-emerald-600 to-blue-600 text-white px-6 py-4 rounded-t-lg shadow-md flex justify-between items-center">
                    <h3 className="text-lg font-semibold">
                      Tenant Information
                    </h3>
                    <button
                      onClick={handleCloseModal}
                      className="text-white text-xl hover:text-gray-200"
                      aria-label="Close modal"
                    >
                      ×
                    </button>
                  </div>

                  {/* Avatar Section */}
                  <div className="flex justify-center -mt-8">
                    <Avatar className="h-20 w-20 ring-4 ring-white shadow-md">
                      <AvatarImage
                        src={
                          selectedTenant.profileImage || "/placeholder-user.jpg"
                        }
                        alt={`${selectedTenant.firstname} ${selectedTenant.lastname}`}
                      />
                      <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-blue-500 text-white font-bold text-lg">
                        {`${selectedTenant.firstname} ${selectedTenant.lastname}`
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </AvatarFallback>
                    </Avatar>
                  </div>

                  {/* Modal Body */}
                  <div className="p-6 space-y-3 text-center">
                    <InfoRow
                      label="Full Name"
                      value={`${selectedTenant.firstname} ${selectedTenant.lastname}`}
                    />
                    <InfoRow label="Role" value={selectedTenant.role} />
                    {selectedTenant.occupation && (
                      <InfoRow
                        label="Occupation"
                        value={selectedTenant.occupation}
                      />
                    )}
                    <InfoRow label="Phone" value={selectedTenant.phone} />
                    <InfoRow label="Email" value={selectedTenant.email} />
                    <InfoRow label="Status" value={selectedTenant.status} />
                    <InfoRow
                      label="Tenant ID"
                      value={`#:${selectedTenant.id}`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="xl:col-span-1 space-y-8">
            {/* Property Stats */}
            <div
              className="animate-in fade-in slide-in-from-right-4 duration-700 delay-600"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm sticky top-8">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Property Statistics
                  </CardTitle>
                  <CardDescription>
                    Performance metrics and details
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Occupancy Rate */}
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">
                        Occupancy Rate
                      </span>
                      <span className="text-lg font-bold text-emerald-600">
                        {occupancyRate}%
                      </span>
                    </div>
                    <Progress value={occupancyRate} className="h-3" />
                    <p className="text-xs text-gray-500">
                      {occupiedUnitsCount} of {property.totalUnits} units
                      occupied
                    </p>
                  </div>

                  <Separator />

                  {/* Financial Info */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">
                      Financial Overview
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">
                          Monthly Revenue:
                        </span>
                        <span className="font-semibold text-emerald-600">
                          {monthlyRevenue.toLocaleString(undefined, {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}{" "}
                          ETB
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">
                          Price per Unit:
                        </span>
                        <span className="font-medium">
                          {(property.pricePerUnit ?? 0).toLocaleString()} ETB
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">
                          Annual Revenue:
                        </span>
                        <span className="font-semibold text-emerald-600">
                          {annualRevenue.toLocaleString(undefined, {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}{" "}
                          ETB
                        </span>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Property Details */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">
                      Property Details
                    </h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Bedrooms:</span>
                        <span className="font-medium">{property.bedrooms}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">
                          Bathrooms:
                        </span>
                        <span className="font-medium">
                          {property.bathrooms}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Area:</span>
                        <span className="font-medium">
                          {property.squareMeters} sqm
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Rating:</span>
                        <div className="flex items-center space-x-1">
                          <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                          <span className="font-medium">{property.rating}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <Separator />

                  {/* Amenities */}
                  <div className="space-y-4">
                    <h4 className="font-semibold text-gray-900">Amenities</h4>
                    <div className="grid grid-cols-1 gap-2">
                      {Array.isArray(property.amenities) &&
                      property.amenities.length > 0 ? (
                        property.amenities.map((amenity, index) => (
                          <span key={index} className="text-sm text-gray-600">
                            • {amenity}
                          </span>
                        ))
                      ) : (
                        <p className="text-sm text-gray-400">
                          No amenities listed.
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Recent Activities */}
            <div
              className="animate-in fade-in slide-in-from-right-4 duration-700 delay-900"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Recent Activities
                  </CardTitle>
                  <CardDescription>
                    Latest updates for this property
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {Array.isArray(recentActivities) ? (
                      recentActivities.map((activity) => (
                        <div
                          key={activity.id}
                          className="flex items-start space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex-shrink-0 mt-1">
                            {activity.type === "payment" && (
                              <div className="w-8 h-8 bg-emerald-100 rounded-full flex items-center justify-center">
                                <DollarSign className="h-4 w-4 text-emerald-600" />
                              </div>
                            )}
                            {activity.type === "maintenance" && (
                              <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                                <Building className="h-4 w-4 text-orange-600" />
                              </div>
                            )}
                            {activity.type === "inquiry" && (
                              <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                                <Eye className="h-4 w-4 text-blue-600" />
                              </div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">
                              {activity.message}
                            </p>
                            <div className="flex items-center justify-between mt-1">
                              <p className="text-xs text-gray-500">
                                {new Date(activity.date).toLocaleDateString()}
                              </p>
                              {activity.amount && (
                                <Badge className="bg-emerald-100 text-emerald-800 text-xs">
                                  {activity.amount}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-500">
                        No recent activity available.
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  className="bg-red-600 text-white hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2 rounded-md px-12 py-6 flex items-center"
                  type="button"
                >
                  <Trash2 className="h-4 w-12 mr-2" />
                  Delete
                </Button>
              </AlertDialogTrigger>

              <AlertDialogContent>
                <Card className="max-w-md mx-auto">
                  <CardContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete Property</AlertDialogTitle>
                      <AlertDialogDescription>
                        Are you sure you want to delete "{property.name}"? This
                        action cannot be undone and will affect all associated
                        leases and tenants.
                      </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter className="mt-6 flex justify-end space-x-3">
                      <AlertDialogCancel className="px-4 py-2 rounded-md border border-gray-300 hover:bg-gray-100 focus:ring-2 focus:ring-gray-400">
                        Cancel
                      </AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                        onClick={() => handleDelete(Number(property.id))}
                      >
                        Delete Property
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </CardContent>
                </Card>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
