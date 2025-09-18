"use client";

import axios from "axios";
import { useState, useEffect } from "react";
import {
  Search,
  Filter,
  Eye,
  MapPin,
  DollarSign,
  Users,
  Star,
  Heart,
  Building,
  Sliders,
  Home,
} from "lucide-react";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import DashboardLayout from "@/components/dashboard-layout";
import Link from "next/link";
import { useParams } from "next/navigation";
import api from "@/lib/api";

type Unit = {
  id: number;
  unitNumber: string;
  floor?: number;
  bedrooms?: number;
  bathrooms?: number;
  squareMeters?: number;
  rentPrice?: number;
  status?: string;
  tenantId?: number;
};

type Property = {
  availability: string;
  id: number;
  name: string;
  address: string;
  totalUnits: number;
  availableUnits: number;
  monthlyRent: number;
  salePrice: number;
  rating: number;
  reviews: number;
  amenities: string[];
  images?: string[];
  featured: boolean;
  pricePerUnit: string;
  units?: Unit[];
  listingType?: "rent" | "sell" | "both";
  minLeaseTerm?: number;
  salePriceRange?: [number, number];
  rentPriceRange?: [number, number];
  squareMeters: number;
};

export default function TenantPropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterAvailability, setFilterAvailability] = useState<
    "all" | "available" | "full"
  >("all");
  const [filterMinLease, setFilterMinLease] = useState<
    "all" | "short" | "long"
  >("all");

  const [filterListingType, setFilterListingType] = useState("all");
  const [favorites, setFavorites] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { tenantId } = useParams();
  const backendUrl = `${process.env.NEXT_PUBLIC_API_URL}`;
  const availableUnits = properties.reduce(
    (sum, p) => sum + p.availableUnits,
    0
  );

  useEffect(() => {
    async function fetchProperties() {
      setLoading(true);
      setError(null);

      try {
        const response = await api.get<Property[]>("/properties");

        const updatedProperties = response.data.map((property) => {
          let availableUnitsCount = 0;

          if (property.totalUnits > 0) {
            // Multi-unit → count only vacant units
            availableUnitsCount =
              property.units?.filter((unit) => unit.status === "vacant")
                .length ?? 0;
          }

          return {
            ...property,
            availableUnits: availableUnitsCount,
          };
        });

        setProperties(updatedProperties);
      } catch (error: unknown) {
        let message = "Failed to fetch properties";
        if (error instanceof Error) message = error.message;
        console.error("Error fetching properties:", message);
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    fetchProperties();
  }, []);

  // First, filter out standalone occupied properties completely
  const visibleProperties = properties.filter(
    (p) => !(p.totalUnits === 0 && p.availability === "occupied")
  );

  // Then apply your existing search/filters on visibleProperties
  const filteredProperties = visibleProperties.filter((property) => {
    const matchesSearch =
      property.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      property.address.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAvailability =
      filterAvailability === "all" ||
      (filterAvailability === "available" &&
        (property.availableUnits > 0 || property.totalUnits === 0)) ||
      (filterAvailability === "full" &&
        property.availableUnits === 0 &&
        property.totalUnits > 0);

    const matchesListingType =
      filterListingType === "all" ||
      property.listingType === filterListingType ||
      property.listingType === "both";

    const matchesMinLease =
      filterMinLease === "all" ||
      !property.minLeaseTerm ||
      (filterMinLease === "short" && property.minLeaseTerm <= 6) ||
      (filterMinLease === "long" && property.minLeaseTerm > 6);

    return (
      matchesSearch &&
      matchesAvailability &&
      matchesListingType &&
      matchesMinLease
    );
  });

  const totalProperties = visibleProperties.length;

  const availableProperties = visibleProperties.filter(
    (p) => p.availableUnits > 0 || p.totalUnits === 0
  ).length;

  const forSaleProperties = visibleProperties.filter(
    (p) => p.listingType === "sell" || p.listingType === "both"
  ).length;

  const toggleFavorite = (propertyId: number) => {
    setFavorites((prev) =>
      prev.includes(propertyId)
        ? prev.filter((id) => id !== propertyId)
        : [...prev, propertyId]
    );
  };

  properties.map((property: Property) => {
    const isBought =
      property.totalUnits === 0
        ? property.salePrice === null
        : property.units?.some((u: Unit) => u.status === "approved");
  });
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
  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="animate-in fade-in duration-1000">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl font-bold bg-gradient-to-r from-emerald-600 to-blue-600 bg-clip-text text-transparent mb-2">
                Browse Properties
              </h1>
              <p className="text-lg text-gray-600">
                Discover your perfect home from verified properties
              </p>
              <p className="text-sm text-gray-500">
                Explore available units and submit rental applications
              </p>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300"
            style={{ animationFillMode: "forwards" }}
          >
            <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-blue-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-600">
                      Total Properties
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {totalProperties}
                    </p>
                  </div>
                  <div className="p-4 rounded-3xl bg-blue-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Building className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div
            className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-450"
            style={{ animationFillMode: "forwards" }}
          >
            <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-600">
                      Available Properties
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {availableProperties}
                    </p>
                  </div>
                  <div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Users className="h-8 w-8 text-emerald-600" />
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
                      Available Units
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {availableUnits}
                    </p>
                  </div>
                  <div className="p-4 rounded-3xl bg-purple-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <DollarSign className="h-8 w-8 text-purple-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
          <div
            className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750"
            style={{ animationFillMode: "forwards" }}
          >
            <Card className="hover:shadow-xl transition-all duration-500 border-l-4 border-emerald-200 group cursor-pointer transform hover:scale-105 bg-white/80 backdrop-blur-sm">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-gray-600">
                      For Sale
                    </p>
                    <p className="text-3xl font-bold text-gray-900">
                      {forSaleProperties}
                    </p>
                  </div>
                  <div className="p-4 rounded-3xl bg-emerald-50 group-hover:scale-125 transition-transform duration-500 shadow-lg">
                    <Home className="h-8 w-8 text-emerald-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Search and Filter */}
        <div
          className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-750"
          style={{ animationFillMode: "forwards" }}
        >
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search properties by name or location..."
                className="pl-10"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
            <div className="flex space-x-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-emerald-300 hover:bg-emerald-50 bg-transparent"
                  >
                    <Sliders className="h-4 w-4 mr-2" />
                    Availability:{" "}
                    {filterAvailability === "all" ? "All" : filterAvailability}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter by Availability</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={() => setFilterAvailability("all")}
                  >
                    All Properties
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setFilterAvailability("available")}
                  >
                    Available Units
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setFilterAvailability("full")}
                  >
                    Fully Occupied
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-blue-300 hover:bg-blue-50 bg-transparent"
                  >
                    <Filter className="h-4 w-4 mr-2" />
                    Type:{" "}
                    {filterListingType === "all" ? "All" : filterListingType}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>Filter by Listing Type</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setFilterListingType("all")}>
                    All Types
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setFilterListingType("rent")}
                  >
                    For Rent
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setFilterListingType("sell")}
                  >
                    For Sale
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setFilterListingType("both")}
                  >
                    Both
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    className="border-purple-300 hover:bg-purple-50 bg-transparent"
                  >
                    <Filter className="h-4 w-4 mr-2" />
                    Lease: {filterMinLease === "all" ? "All" : filterMinLease}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>
                    Filter by Min Lease Term
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => setFilterMinLease("all")}>
                    All Terms
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterMinLease("short")}>
                    Short Term (≤6 months)
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => setFilterMinLease("long")}>
                    Long Term ({">"}6 months)
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>

        {/* Properties Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProperties.map((property, index) => (
            <div
              key={property.id}
              className="animate-in fade-in slide-in-from-bottom-4 duration-700"
              style={{
                animationDelay: `${index * 150 + 900}ms`,
                animationFillMode: "forwards",
              }}
            >
              {!(
                property.totalUnits === 0 &&
                property.availability === "occupied"
              ) && (
                <Card className="hover:shadow-xl transition-all duration-500 group cursor-pointer transform hover:scale-105 bg-white/90 backdrop-blur-sm">
                  <div className="relative">
                    {property.images?.length ? (
                      <div className="grid grid-cols-2 gap-2 p-2">
                        {property.images.slice(0, 2).map((imgName, idx) => (
                          <img
                            key={idx}
                            src={`${backendUrl}$/{imgName}`} // <- no extra /uploads/properties/
                            alt={`Property ${idx}`}
                            className="object-cover w-full h-40 rounded"
                          />
                        ))}
                      </div>
                    ) : (
                      <img
                        src="/default.jpg"
                        alt="Default property"
                        className="w-full h-48 object-cover rounded"
                      />
                    )}

                    <div className="absolute top-3 left-3 flex space-x-2">
                      {/* Featured badge */}
                      {property.featured && (
                        <Badge className="bg-yellow-500 text-white">
                          Featured
                        </Badge>
                      )}

                      {/* Availability badge */}
                      {property.availableUnits > 0 ? (
                        <Badge className="bg-emerald-500 text-white">
                          Available
                        </Badge>
                      ) : (
                        <Badge className="bg-green-500 text-white">
                          Available
                        </Badge>
                      )}

                      {/* Listing type badge */}
                      <Badge
                        className={
                          property.listingType === "rent"
                            ? "bg-green-700 text-white"
                            : property.listingType === "sell"
                            ? "bg-blue-700 text-white"
                            : "bg-purple-500 text-white"
                        }
                      >
                        {property.listingType === "rent"
                          ? "For Rent"
                          : property.listingType === "sell"
                          ? "For Sale"
                          : "For Rent & Sale"}
                      </Badge>
                    </div>

                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-3 right-3 h-8 w-8 rounded-full bg-white/80 hover:bg-white"
                      onClick={() => toggleFavorite(property.id)}
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          favorites.includes(property.id)
                            ? "fill-red-500 text-red-500"
                            : "text-gray-600"
                        }`}
                      />
                    </Button>
                  </div>

                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="text-lg font-semibold group-hover:text-emerald-600 transition-colors">
                          {property.name}
                        </CardTitle>
                        <CardDescription className="flex items-center mt-1">
                          <MapPin className="h-4 w-4 mr-1" />
                          {property.address}
                        </CardDescription>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    {/* Rating and Reviews */}
                    <div className="flex items-center space-x-2">
                      <div className="flex items-center space-x-1">
                        <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-medium">{property.rating}</span>
                      </div>
                      <span className="text-sm text-gray-500">
                        ({property.reviews} reviews)
                      </span>
                    </div>

                    {/* Stats */}
                    <div className="grid grid-cols-3 gap-4 text-center">
                      {/* Total Units */}
                      <div>
                        <div className="flex items-center justify-center mb-1">
                          <Building className="h-4 w-4 text-gray-500" />
                        </div>
                        <p className="text-sm font-medium">
                          {property.totalUnits === 0
                            ? "Standalone Homes"
                            : property.totalUnits}
                        </p>
                        <p className="text-xs text-gray-500">Total Units</p>
                      </div>

                      {/* Available Units */}
                      <div>
                        <div className="flex items-center justify-center mb-1">
                          <Users className="h-4 w-4 text-gray-500" />
                        </div>

                        <p className="text-sm font-medium">
                          {property.totalUnits === 0
                            ? `${property.squareMeters} m²`
                            : property.availableUnits ?? "N/A"}
                        </p>

                        <p className="text-xs text-gray-500">
                          {property.totalUnits === 0
                            ? "Property Size"
                            : "Available Units"}
                        </p>
                      </div>

                      {/* Price */}
                      <div>
                        <div className="flex items-center justify-center mb-1">
                          <DollarSign className="h-4 w-4 text-gray-500" />
                        </div>
                        {property.totalUnits === 0 ? (
                          <>
                            {["sell", "both"].includes(
                              property.listingType || ""
                            ) &&
                              property.salePrice && (
                                <>
                                  <p className="text-sm font-medium text-yellow-600">
                                    {" "}
                                    {`${property.salePrice.toLocaleString()} ETB`}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    Sale Price
                                  </p>
                                </>
                              )}
                            {["rent", "both"].includes(
                              property.listingType || ""
                            ) &&
                              property.monthlyRent && (
                                <>
                                  <p className="text-sm font-medium">
                                    {" "}
                                    {`${property.monthlyRent.toLocaleString()} ETB`}
                                  </p>
                                  <p className="text-xs text-gray-500">
                                    Monthly Rent
                                  </p>
                                </>
                              )}
                          </>
                        ) : (
                          <>
                            <p className="text-sm font-medium">
                              {property.pricePerUnit ?? "-"}
                            </p>
                            <p className="text-xs text-gray-500">
                              {property.listingType === "sell"
                                ? "Sale Price Range"
                                : "Rent Range"}
                            </p>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Amenities */}
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-700">
                        Amenities:
                      </p>
                      <div className="flex flex-wrap gap-1">
                        {(property.amenities ?? [])
                          .slice(0, 3)
                          .map((amenity, i) => (
                            <Badge
                              key={i}
                              variant="outline"
                              className="text-xs"
                            >
                              {amenity}
                            </Badge>
                          ))}
                        {(property.amenities ?? []).length > 3 && (
                          <Badge variant="outline" className="text-xs">
                            +{(property.amenities ?? []).length - 3} more
                          </Badge>
                        )}
                      </div>
                    </div>

                    {/* Lease Term Info */}
                    {property.listingType !== "sell" &&
                      property.minLeaseTerm && (
                        <div className="text-center p-2 rounded-lg bg-blue-50 border border-blue-200">
                          <p className="text-xs text-blue-700">
                            Min Lease: {property.minLeaseTerm} months
                          </p>
                        </div>
                      )}

                    {/* Actions */}
                    <div className="flex justify-center space-x-4 pt-4">
                      {/* View Details button always visible */}
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        asChild
                      >
                        <Link
                          href={`/dashboard/tenant/properties/${property.id}`}
                        >
                          View Details
                        </Link>
                      </Button>

                      {/* Conditional buttons */}
                      {property.totalUnits === 0 ? (
                        <>
                          {/* Rent Now button (only if not occupied) */}
                          {["rent", "both"].includes(
                            property.listingType || ""
                          ) &&
                            property.monthlyRent &&
                            property.availability !== "occupied" && ( // <-- added check
                              <Button
                                size="sm"
                                className="flex-1 bg-gradient-to-r from-blue-600 to-emerald-600 hover:from-blue-700 hover:to-emerald-700"
                                asChild
                              >
                                <Link
                                  href={`/dashboard/tenant/properties/${property.id}/rent`}
                                >
                                  Rent Now
                                </Link>
                              </Button>
                            )}

                          {/* Buy button (only if not occupied) */}
                          {["sell", "both"].includes(
                            property.listingType || ""
                          ) &&
                            property.salePrice &&
                            property.availability !== "occupied" && ( // <-- added check
                              <Button
                                size="sm"
                                variant="outline"
                                className="flex-1 border-2 border-yellow-400 hover:border-blue-300 hover:bg-blue-100 text-yellow-700 hover:text-blue-700"
                                asChild
                              >
                                <Link
                                  href={`/dashboard/tenant/properties/${property.id}/buy`}
                                >
                                  Buy
                                </Link>
                              </Button>
                            )}
                        </>
                      ) : (
                        // Existing logic for properties with units
                        <Button
                          size="sm"
                          className="flex-1 bg-gradient-to-r from-emerald-600 to-blue-600 hover:from-emerald-700 hover:to-blue-700"
                          asChild
                        >
                          <Link
                            href={`/dashboard/tenant/properties/${property.id}/units`}
                          >
                            View Units
                          </Link>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          ))}
        </div>

        {/* Empty State */}
        {filteredProperties.length === 0 && (
          <Card className="text-center py-12">
            <CardContent>
              <Building className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                No properties found
              </h3>
              <p className="text-gray-600 mb-4">
                {searchTerm || filterAvailability !== "all"
                  ? "Try adjusting your search or filter criteria."
                  : "No properties available at the moment."}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
