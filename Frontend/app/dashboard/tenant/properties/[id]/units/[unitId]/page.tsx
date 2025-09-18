"use client";

import React, { useState, useEffect } from "react";
import {
  Building,
  MapPin,
  ArrowLeft,
  Home,
  DollarSign,
  Calendar,
  Bed,
  Bath,
  Star,
  Phone,
  Mail,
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
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import axios from "axios";
import { useToast } from "@/hooks/use-toast";

interface Property {
  id: number;
  name: string;
  address: string;
  rating?: number;
  reviews?: number;
}

interface Unit {
  id: number;
  unitNumber: string;
  floor?: number;
  bedrooms?: number;
  bathrooms?: number;
  area?: string;
  monthlyRent?: number;
  deposit?: number;
  listingType?: string;
  status?: string;
  description?: string;
  amenities?: string[];
  salePrice?: number;
  images?: string[];
  availableFrom?: string;
  leaseTerm?: string;
  size: number;
  furnished?: boolean;
  petsAllowed?: boolean;
  smokingAllowed?: boolean;
}

interface Owner {
  name: string;
  phone: string;
  email: string;
  company?: string;
  avatar?: string;
}

export default function UnitDetailsPage() {
  const params = useParams() as {
    id: string;
    unitId: string;
    tenantId: string;
  };
  const propertyId = Number(params.id);
  const unitId = Number(params.unitId);
  const tenantId = Number(params.tenantId);
  const { toast } = useToast();

  const [property, setProperty] = useState<Property | null>(null);
  const [unit, setUnit] = useState<Unit | null>(null);
  const [owner, setOwner] = useState<Owner | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedImage, setSelectedImage] = useState(0);

  const backendUrl = `${process.env.NEXT_PUBLIC_API_URL}`;

  useEffect(() => {
    if (
      !propertyId ||
      !unitId ||
      isNaN(Number(propertyId)) ||
      isNaN(Number(unitId))
    ) {
      setError("Invalid property or unit ID.");
      setLoading(false);
      return;
    }
    async function fetchData() {
      setLoading(true);
      setError(null);

      const token = localStorage.getItem("accessToken") || "";

      try {
        const propertyReq = axios
          .get<Property>(`${backendUrl}/tenant/properties/${propertyId}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          .then((res) => {
            setProperty(res.data);
            console.log("Property loaded:", res.data);
          })
          .catch((err) => {
            if (err.response?.status === 404) {
              setError("Property not found.");
            } else {
              console.error("Property fetch failed:", err);
              setError((prev) => prev || "Failed to load property data.");
            }
          });

        const unitReq = axios
          .get<Unit>(`${backendUrl}/properties/${propertyId}/units/${unitId}`, {
            headers: { Authorization: `Bearer ${token}` },
          })
          .then((res) => {
            setUnit(res.data);
            console.log("Unit loaded:", res.data);
          })
          .catch((err) => {
            if (err.response?.status === 404) {
              setError("Unit not found.");
            } else {
              console.error("Unit fetch failed:", err);
              setError((prev) => prev || "Failed to load unit data.");
            }
          });

        const ownerReq = axios
          .get<Owner>(
            `${backendUrl}/owner/properties/${propertyId}/units/${unitId}/owner`,
            {
              headers: { Authorization: `Bearer ${token}` },
            }
          )
          .then((res) => {
            setOwner(res.data);
            console.log("Owner loaded:", res.data);
          })
          .catch((err) => {
            console.error("Owner fetch failed:", err);
            setError((prev) => prev || "Failed to load owner data.");
          });

        await Promise.all([propertyReq, unitReq, ownerReq]);
      } catch (err: any) {
        console.error("Unexpected fetch error:", err);
        setError(err.message || "Unexpected error while loading data.");
        toast({
          title: "Error",
          description: err.message,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [propertyId, unitId, toast]);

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

  if (error && (!property || !unit)) {
    return (
      <DashboardLayout>
        <p className="text-red-600">
          {!property && !unit
            ? "Invalid property and unit ID."
            : !property
            ? "Invalid property ID."
            : "Invalid unit ID."}
        </p>
      </DashboardLayout>
    );
  }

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
              <Link href={`/dashboard/tenant/properties/${propertyId}/units`}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Units
              </Link>
            </Button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
                <h1 className="text-2xl font-bold">Unit {unit?.unitNumber}</h1>
              </h1>
              <p className="text-lg text-gray-600 flex items-center">
                <Building className="h-5 w-5 mr-2" />
                {property?.name}
              </p>
              <p className="text-sm text-gray-500 flex items-center mt-1">
                <MapPin className="h-4 w-4 mr-1" />
                {property?.address}
              </p>
            </div>
            <div className="flex space-x-3">
              <Button
                variant="outline"
                className="border-blue-300 hover:bg-blue-50"
              >
                Schedule Tour
              </Button>
              {["rent", "both"].includes(unit?.listingType ?? "") && (
                <Button
                  asChild
                  className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700 shadow-lg transform hover:scale-105 transition-all duration-300"
                >
                  <Link
                    href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/rent`}
                  >
                    Request to Rent
                  </Link>
                </Button>
              )}

              {["sell", "both"].includes(unit?.listingType ?? "") && (
                <Button
                  asChild
                  className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700 shadow-lg transform hover:scale-105 transition-all duration-300"
                >
                  <Link
                    href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/buy`}
                  >
                    Request to Buy
                  </Link>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Unit Overview */}
        <div
          className="animate-in fade-in slide-in-from-top-4 duration-700 delay-300"
          style={{ animationFillMode: "forwards" }}
        >
          <Card className="shadow-xl border-0 bg-gradient-to-r from-emerald-50 to-blue-50 backdrop-blur-sm">
            <CardHeader>
              <CardTitle className="flex items-center space-x-3 text-xl">
                <Home className="h-6 w-6 text-emerald-600" />
                <span>Unit Overview</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Price Section */}
                <div className="space-y-2">
                  {["rent", "both"].includes(unit?.listingType ?? "") && (
                    <>
                      <p className="text-sm font-medium text-gray-500">
                        Monthly Rent
                      </p>
                      <p className="text-3xl font-bold text-emerald-600">
                        {(unit?.monthlyRent ?? 0).toLocaleString()} ETB
                      </p>
                      <p className="text-sm text-gray-600">
                        Deposit: {(unit?.deposit ?? 0).toLocaleString()} ETB
                      </p>
                    </>
                  )}

                  {["sell", "both"].includes(unit?.listingType ?? "") && (
                    <>
                      <p className="text-sm font-medium text-gray-500">
                        Sale Price
                      </p>
                      <p className="text-3xl font-bold text-yellow-600">
                        {(unit?.salePrice ?? 0).toLocaleString()} ETB
                      </p>
                    </>
                  )}
                </div>

                {/* Unit Details */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-500">
                    Unit Details
                  </p>
                  <p className="text-lg font-semibold text-gray-900">
                    {unit?.area}
                  </p>
                  <p className="text-sm text-gray-600">
                    {unit?.bedrooms} bed • {unit?.bathrooms} bath
                  </p>
                </div>

                {/* Availability */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-500">
                    Available From
                  </p>
                  <p className="text-lg font-semibold text-gray-900">
                    {unit?.availableFrom}
                  </p>
                  <p className="text-sm text-gray-600">
                    Lease: {unit?.leaseTerm}
                  </p>
                </div>

                {/* Property Rating */}
                <div className="space-y-2">
                  <p className="text-sm font-medium text-gray-500">
                    Property Rating
                  </p>
                  <div className="flex items-center space-x-1">
                    <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
                    <span className="text-lg font-semibold">
                      {property?.rating}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {property?.reviews} reviews
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* Images and Details */}
          <div className="xl:col-span-2 space-y-8">
            {/* Image Gallery */}
            <div
              className="animate-in fade-in slide-in-from-left-4 duration-700 delay-600"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Unit Images
                  </CardTitle>
                  <CardDescription>
                    Visual tour of Unit {unit?.unitNumber}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {/* Main Image */}
                    <>
                      {/* Main Image */}
                      <div className="relative w-full h-[350px] rounded-lg overflow-hidden bg-gray-100 flex items-center justify-center">
                        {unit?.images && unit.images.length > 0 ? (
                          <img
                            src={`${backendUrl.replace(/\/$/, "")}${
                              unit.images[selectedImage]
                            }`}
                            alt={`Unit ${unit.unitNumber} Image`}
                            className="w-[900px] h-full "
                            loading="lazy"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).src =
                                "/default-unit-image.jpg";
                            }}
                          />
                        ) : (
                          <img
                            src="/default-unit-image.jpg"
                            alt="Default Unit"
                            className="w-full h-full object-cover"
                          />
                        )}
                      </div>

                      {/* Thumbnail Gallery */}
                      {unit?.images && unit.images.length > 0 && (
                        <div className="grid grid-cols-4 gap-2 mt-2">
                          {unit.images.map((imgPath, index) => (
                            <button
                              key={index}
                              onClick={() => setSelectedImage(index)}
                              className={`relative rounded-lg overflow-hidden transition-all duration-300 ${
                                selectedImage === index
                                  ? "ring-2 ring-emerald-500 scale-105"
                                  : "hover:scale-105 hover:shadow-sm"
                              }`}
                            >
                              <img
                                src={`${backendUrl.replace(
                                  /\/$/,
                                  ""
                                )}${imgPath}`}
                                alt={`Thumbnail ${index + 1}`}
                                className="w-full h-16 object-cover"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).src =
                                    "/default-unit-image.jpg";
                                }}
                              />
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Unit Description */}
            <div
              className="animate-in fade-in slide-in-from-left-4 duration-700 delay-900"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    About This Unit
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-gray-700 leading-relaxed text-lg mb-6">
                    {unit?.description}
                  </p>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                    <div className="text-center p-4 rounded-xl bg-blue-50 border border-blue-200">
                      <Bed className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-blue-600">
                        {unit?.bedrooms}
                      </p>
                      <p className="text-sm text-blue-700">Bedrooms</p>
                    </div>
                    <div className="text-center p-4 rounded-xl bg-purple-50 border border-purple-200">
                      <Bath className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-purple-600">
                        {unit?.bathrooms}
                      </p>
                      <p className="text-sm text-purple-700">Bathrooms</p>
                    </div>
                    <div className="text-center p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                      <Home className="h-8 w-8 text-emerald-600 mx-auto mb-2" />
                      <p className="text-1xl font-bold text-emerald-600">
                        {unit?.size} square meter
                      </p>
                      <p className="text-sm text-emerald-700">Total Area</p>
                    </div>
                    <div className="text-center p-4 rounded-xl bg-orange-50 border border-orange-200">
                      <Building className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                      <p className="text-2xl font-bold text-orange-600">
                        {unit?.bathrooms}
                      </p>
                      <p className="text-sm text-orange-700">Floor</p>
                    </div>
                  </div>

                  <Separator className="my-6" />

                  <div>
                    <h4 className="font-semibold mb-3 text-gray-900">
                      Unit Features
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                      {unit?.amenities && unit.amenities.length > 0 ? (
                        unit.amenities.map((amenity, index) => (
                          <div
                            key={index}
                            className="flex items-center space-x-2 p-3 rounded-xl bg-emerald-50 border border-emerald-100"
                          >
                            <div className="w-2 h-2 bg-emerald-500 rounded-full" />
                            <span className="text-sm text-emerald-700 font-medium">
                              {amenity}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">
                          No amenities listed.
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Sidebar */}
          <div className="xl:col-span-1 space-y-8">
            {/* Rental Information */}
            <div
              className="animate-in fade-in slide-in-from-right-4 duration-700 delay-600"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm sticky top-8">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Rental Information
                  </CardTitle>
                  <CardDescription>Financial details and terms</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-4">
                    {["rent", "both"].includes(unit?.listingType ?? "") && (
                      <div className="flex justify-between items-center p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                        <span className="text-sm font-medium text-emerald-700">
                          Monthly Rent:
                        </span>
                        <span className="text-lg font-bold text-emerald-600">
                          {(unit?.monthlyRent ?? 0).toLocaleString()} ETB
                        </span>
                      </div>
                    )}

                    {["sell", "both"].includes(unit?.listingType ?? "") && (
                      <div className="flex justify-between items-center p-3 rounded-xl bg-yellow-50 border border-yellow-200">
                        <span className="text-sm font-medium text-yellow-700">
                          Sale Price:
                        </span>
                        <span className="text-lg font-bold text-yellow-600 ml-16">
                          {(unit?.salePrice ?? 0).toLocaleString()} ETB
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between items-center p-3 rounded-xl bg-blue-50 border border-blue-200">
                      <span className="text-sm font-medium text-blue-700">
                        Security Deposit:
                      </span>
                      <span className="text-lg font-bold text-blue-600">
                        {(unit?.deposit ?? 0).toLocaleString()} ETB
                      </span>
                    </div>

                    <div className="flex justify-between items-center p-3 rounded-xl bg-purple-50 border border-purple-200">
                      <span className="text-sm font-medium text-purple-700">
                        Available From:
                      </span>
                      <span className="text-sm font-bold text-purple-600">
                        {unit?.availableFrom
                          ? new Date(unit.availableFrom).toLocaleDateString()
                          : "N/A"}
                      </span>
                    </div>

                    <div className="flex justify-between items-center p-3 rounded-xl bg-orange-50 border border-orange-200">
                      <span className="text-sm font-medium text-orange-700">
                        Unit Size:
                      </span>
                      <span className="text-sm font-bold text-orange-600">
                        {unit?.size ?? "N/A"} m²
                      </span>
                    </div>
                  </div>

                  <Separator />

                  <div className="space-y-3">
                    <h4 className="font-semibold text-gray-900">
                      Unit Policies
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Furnished:</span>
                        <Badge
                          className={
                            unit?.furnished
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-800"
                          }
                        >
                          {unit?.furnished ? "Yes" : "No"}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Pets Allowed:</span>
                        <Badge
                          className={
                            unit?.petsAllowed
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-800"
                          }
                        >
                          {unit?.petsAllowed ? "Yes" : "No"}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Smoking:</span>
                        <Badge
                          className={
                            unit?.smokingAllowed
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-100 text-gray-800"
                          }
                        >
                          {unit?.smokingAllowed ? "Allowed" : "Not Allowed"}
                        </Badge>
                      </div>
                    </div>
                  </div>

                  {["rent", "both"].includes(unit?.listingType ?? "") && (
                    <Button
                      asChild
                      className="w-full bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
                    >
                      <Link
                        href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/rent`}
                      >
                        Request to Rent This Unit
                      </Link>
                    </Button>
                  )}

                  {["sell", "both"].includes(unit?.listingType ?? "") && (
                    <Button
                      asChild
                      className="w-full bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-700 hover:to-orange-700"
                    >
                      <Link
                        href={`/dashboard/tenant/properties/${propertyId}/units/${unitId}/buy`}
                      >
                        Request to Buy This Unit
                      </Link>
                    </Button>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Owner Contact */}
            <div
              className="animate-in fade-in slide-in-from-right-4 duration-700 delay-900"
              style={{ animationFillMode: "forwards" }}
            >
              <Card className="shadow-xl border-0 bg-white/95 backdrop-blur-sm">
                <CardHeader>
                  <CardTitle className="text-xl font-bold text-gray-900">
                    Property Owner
                  </CardTitle>
                  <CardDescription>Contact for inquiries</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {owner && (
                      <div className="flex items-center space-x-4 p-4 rounded-xl bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-100">
                        <Avatar className="h-12 w-12 ring-4 ring-purple-200">
                          <AvatarImage src={owner.avatar ?? undefined} />
                          <AvatarFallback className="bg-gradient-to-br from-purple-500 to-blue-500 text-white font-bold">
                            {owner.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900">
                            {owner.name}
                          </p>
                          <p className="text-sm text-gray-600">
                            Property Owner
                          </p>
                          <p className="text-sm text-purple-600 font-medium">
                            {owner.company}
                          </p>
                        </div>
                      </div>
                    )}

                    {owner && (
                      <div className="space-y-3">
                        <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                          <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                            <Phone className="h-5 w-5 text-emerald-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {owner.phone}
                            </p>
                            <p className="text-xs text-gray-500">Phone</p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3 p-3 rounded-xl hover:bg-gray-50 transition-colors">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <Mail className="h-5 w-5 text-blue-600" />
                          </div>
                          <div>
                            <p className="text-sm font-medium text-gray-900">
                              {owner.email}
                            </p>
                            <p className="text-xs text-gray-500">Email</p>
                          </div>
                        </div>
                      </div>
                    )}

                    <Button
                      variant="outline"
                      className="w-full border-emerald-300 hover:bg-emerald-50"
                    >
                      Send Message
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
