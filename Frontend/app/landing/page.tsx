"use client";

import { useState, useRef, useEffect } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { useInView } from "react-intersection-observer";
import api from "@/lib/api";
import {
	Search,
	Star,
	MapPin,
	Bed,
	Bath,
	Car,
	Wifi,
	Shield,
	Building2,
	ArrowRight,
	Heart,
	Eye,
	Users,
	Home,
	ChevronLeft,
	ChevronRight,
	Mail,
	Phone,
	Store,
} from "lucide-react";

// Frontend Property type
type Property = {
	id: number;
	title: string;
	type: string;
	price: number;
	rating: number;
	reviews: number;
	bedrooms: number;
	bathrooms: number;
	area: string;
	featured: boolean;
	images: string[];
	amenities: string[];
	description: string;
	yearBuilt: number;
	leaseTerms: string;
	representative: {
		name: string;
		phone: string;
		email: string;
	};
	units?: any[];
};
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import {
	Dialog,
	DialogContent,
	DialogHeader,
	DialogTitle,
	DialogDescription,
	DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";

// Expanded testimonials
const testimonials = [
	{
		name: "Abebe Kebede",
		role: "Tenant",
		text: "Found my dream apartment in just days! Akeray made renting so easy.",
		image: "https://randomuser.me/api/portraits/men/1.jpg",
	},
	{
		name: "Meron Tesfaye",
		role: "Owner",
		text: "Listing my property was seamless, and I got tenants quickly!",
		image: "https://randomuser.me/api/portraits/women/2.jpg",
	},
	{
		name: "Yared Alemayehu",
		role: "Tenant",
		text: "The search filters made finding my perfect home a breeze!",
		image: "https://randomuser.me/api/portraits/men/3.jpg",
	},
	{
		name: "Selamawit Bekele",
		role: "Tenant",
		text: "Akeray’s platform is user-friendly, and the support team is amazing!",
		image: "https://randomuser.me/api/portraits/women/4.jpg",
	},
	{
		name: "Dawit Tadesse",
		role: "Owner",
		text: "I listed my office space and had inquiries within hours!",
		image: "https://randomuser.me/api/portraits/men/5.jpg",
	},
	{
		name: "Lidya Asfaw",
		role: "Tenant",
		text: "The variety of properties on Akeray helped me find exactly what I needed.",
		image: "https://randomuser.me/api/portraits/women/6.jpg",
	},
];

export default function LandingPage() {
	const [searchTerm, setSearchTerm] = useState("");
	const [filterType, setFilterType] = useState("all");
	const [filterPrice, setFilterPrice] = useState("all");
	const [selectedProperty, setSelectedProperty] = useState<any>(null);
	const [currentImageIndex, setCurrentImageIndex] = useState(0);
	const [properties, setProperties] = useState<Property[]>([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const backendUrl = "http://localhost:5000";

	useEffect(() => {
		if (selectedProperty) {
			setCurrentImageIndex(0);
		}
	}, [selectedProperty]);

	useEffect(() => {
		const fetchProperties = async () => {
			try {
				setLoading(true);
				const response = await api.get("/public/properties");
				const mapped: Property[] = (response.data as any[]).map((p: any) => {
					const images: string[] = Array.isArray(p.images)
						? p.images
						: Array.isArray(p.units) &&
							p.units.length > 0 &&
							Array.isArray(p.units[0].images)
							? p.units[0].images
							: [];

					const bedrooms = Number(p.bedrooms ?? p.units?.[0]?.bedrooms ?? 0);
					const bathrooms = Number(p.bathrooms ?? p.units?.[0]?.bathrooms ?? 0);
					const price = Number(
						p.pricePerUnit ?? p.monthlyRent ?? p.units?.[0]?.monthlyRent ?? 0,
					);

					return {
						id: Number(p.id),
						title: String(p.name ?? p.title ?? "Property"),
						type: String(p.type ?? "Property"),
						price,
						rating: Number(p.rating ?? 0),
						reviews: Number(p.reviews ?? 0),
						bedrooms,
						bathrooms,
						area: String(p.area ?? p.city ?? ""),
						featured: Boolean(p.featured),
						images,
						amenities: Array.isArray(p.amenities) ? p.amenities : [],
						description: String(p.description ?? ""),
						yearBuilt: Number(p.yearBuilt ?? 0),
						leaseTerms: p.minLeaseTerm
							? `${p.minLeaseTerm} months min`
							: "Flexible",
						representative: {
							name:
								p.owner?.firstname || p.owner?.lastname
									? `${p.owner?.firstname ?? ""} ${p.owner?.lastname ?? ""
										}`.trim()
									: "Owner",
							phone: p.owner?.phone ?? "",
							email: p.owner?.email ?? "",
						},
						units: Array.isArray(p.units) ? p.units : [],
					};
				});
				setProperties(mapped);
				console.log(mapped);
			} catch (err) {
				console.error("Error fetching properties:", err);
				setError("Failed to load properties. Please try again later.");
			} finally {
				setLoading(false);
			}
		};

		fetchProperties();
	}, []);

	// Parallax for hero and sections
	const heroRef = useRef(null);
	const { scrollY } = useScroll();
	const heroBgY = useTransform(scrollY, [0, 600], [0, 200]);
	const heroTextY = useTransform(scrollY, [0, 600], [0, 50]);

	// Animation triggers
	const [featuredRefView, featuredInView] = useInView({ threshold: 0.3 });
	const [allRefView, allInView] = useInView({ threshold: 0.3 });
	const [ctaRefView, ctaInView] = useInView({ threshold: 0.3 });

	// Filter properties
	const filteredProperties = properties.filter((property) => {
		const matchesSearch =
			property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
			property.type.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesType =
			filterType === "all" ||
			property.type.toLowerCase() === filterType.toLowerCase();
		const matchesPrice =
			filterPrice === "all" ||
			(filterPrice === "low" && property.price < 20000) ||
			(filterPrice === "medium" &&
				property.price >= 20000 &&
				property.price < 35000) ||
			(filterPrice === "high" && property.price >= 35000);
		return matchesSearch && matchesType && matchesPrice;
	});

	const featuredProperties = filteredProperties.filter((p) => p.featured);
	const regularProperties = filteredProperties.filter((p) => !p.featured);

	// Render star ratings
	const renderStars = (rating: number) => {
		return Array.from({ length: 5 }, (_, i) => (
			<Star
				key={i}
				className={`h-4 w-4 ${i < Math.floor(rating)
						? "fill-yellow-400 text-yellow-400"
						: "text-gray-300"
					}`}
			/>
		));
	};

	// Property type icon
	const getTypeIcon = (type: string) => {
		switch (type.toLowerCase()) {
			case "apartment":
				return <Building2 className="h-5 w-5" />;
			case "house":
				return <Home className="h-5 w-5" />;
			case "condo":
				return <Building2 className="h-5 w-5" />;
			case "townhouse":
				return <Home className="h-5 w-5" />;
			case "shop":
				return <span>🏪</span>;
			case "office":
				return <span>🏢</span>;
			case "villa":
				return <Home className="h-5 w-5" />;
			case "building":
				return <Building2 className="h-5 w-5" />;
			default:
				return <Home className="h-5 w-5" />;
		}
	};

	// Image carousel navigation
	const nextImage = () => {
		if (selectedProperty) {
			setCurrentImageIndex(
				(prev) => (prev + 1) % selectedProperty.images.length,
			);
		}
	};

	const prevImage = () => {
		if (selectedProperty) {
			setCurrentImageIndex((prev) =>
				prev === 0 ? selectedProperty.images.length - 1 : prev - 1,
			);
		}
	};

	return (
		<div className="min-h-screen bg-neutral-50 font-poppins text-foreground">
			{/* Header */}
			{/* Transparent Header with Glassmorphism */}
			<motion.header
				className="fixed top-0 z-50 w-full transition-all duration-300 glass border-b border-white/20"
				initial={{ y: -100 }}
				animate={{ y: 0 }}
				transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
			>
				<div className="container mx-auto px-6 py-4 flex items-center justify-between">
					<motion.div 
						className="flex items-center space-x-3 group cursor-pointer"
						whileHover={{ scale: 1.02 }}
					>
						<div className="w-11 h-11 bg-primaryBlue-600 rounded-xl flex items-center justify-center shadow-lg group-hover:rotate-6 transition-transform">
							<Building2 className="h-6 w-6 text-white" />
						</div>
						<div className="flex flex-col">
							<h1 className="font-bold text-2xl tracking-tight text-primaryBlue-600">
								Akeray
							</h1>
							<p className="text-[10px] uppercase tracking-widest text-gray-500 font-semibold">
								Property Marketplace
							</p>
						</div>
					</motion.div>
					
					<div className="hidden md:flex items-center space-x-8">
						<Link href="#" className="text-sm font-medium text-gray-600 hover:text-primaryBlue-600 transition-colors">Properties</Link>
						<Link href="#" className="text-sm font-medium text-gray-600 hover:text-primaryBlue-600 transition-colors">Services</Link>
						<Link href="#" className="text-sm font-medium text-gray-600 hover:text-primaryBlue-600 transition-colors">About</Link>
					</div>

					<div className="flex items-center space-x-4">
						<Button
							variant="ghost"
							asChild
							className="text-gray-600 hover:text-primaryBlue-600 font-medium"
						>
							<Link href="/login">Login</Link>
						</Button>
						<Dialog>
							<DialogTrigger asChild>
								<Button className="bg-primaryBlue-600 hover:bg-primaryBlue-700 text-white rounded-full px-6 shadow-premium transition-all hover:shadow-premium-hover">
									Get Started
								</Button>
							</DialogTrigger>
							<DialogContent className="sm:max-w-md bg-white rounded-3xl p-0 overflow-hidden border-none shadow-2xl">
								<div className="bg-primaryBlue-600 p-8 text-white text-center">
									<h2 className="text-2xl font-bold mb-2">Join Akeray</h2>
									<p className="text-white/80 text-sm">Choose your path to get started</p>
								</div>
								<div className="p-8 space-y-4">
									<Button
										asChild
										className="w-full h-16 bg-primaryBlue-50 hover:bg-primaryBlue-100 text-primaryBlue-600 border-2 border-primaryBlue-200 rounded-2xl flex flex-col items-center justify-center transition-all group"
									>
										<Link href="/signup/owner">
											<span className="font-bold">List as Owner</span>
											<span className="text-[10px] uppercase tracking-wider opacity-60">Manage your properties</span>
										</Link>
									</Button>
									<Button
										asChild
										className="w-full h-16 bg-white hover:bg-neutral-50 text-gray-800 border-2 border-neutral-100 rounded-2xl flex flex-col items-center justify-center transition-all group"
									>
										<Link href="/signup/tenant">
											<span className="font-bold">Find as Tenant</span>
											<span className="text-[10px] uppercase tracking-wider opacity-60">Browse available rentals</span>
										</Link>
									</Button>
								</div>
							</DialogContent>
						</Dialog>
					</div>
				</div>
			</motion.header>

			{/* Immersive Hero Section */}
			<section ref={heroRef} className="relative h-screen min-h-[700px] flex items-center justify-center overflow-hidden">
				{/* Parallax Layers */}
				<motion.div
					style={{ y: heroBgY, scale: 1.1 }}
					className="absolute inset-0 z-0"
				>
					<div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&q=80&w=2000')] bg-cover bg-center" />
					<div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-neutral-50" />
				</motion.div>

				<div className="relative z-10 container mx-auto px-6 text-center">
					<motion.div
						initial={{ opacity: 0, y: 30 }}
						animate={{ opacity: 1, y: 0 }}
						transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
						className="max-w-4xl mx-auto"
					>
						<Badge className="bg-primaryBlue-600/20 text-primaryBlue-300 border-primaryBlue-400/30 px-4 py-1 mb-6 backdrop-blur-sm">
							✨ Ethiopia's #1 Property Platform
						</Badge>
						<h1 className="text-5xl md:text-7xl font-bold mb-6 text-white tracking-tight leading-[1.1]">
							Unlock Your <span className="text-primaryBlue-300">Dream Home</span> <br className="hidden md:block" /> in Ethiopia
						</h1>
						<p className="text-lg md:text-xl text-white/80 mb-10 max-w-2xl mx-auto leading-relaxed">
							Connect with verified property owners and find premium apartments, 
							offices, and homes designed for your lifestyle.
						</p>
						
						<div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
							<Button
								size="lg"
								className="bg-white text-primaryBlue-600 hover:bg-neutral-100 rounded-full px-8 h-14 text-lg font-bold shadow-2xl transition-all hover:scale-105"
								asChild
							>
								<Link href="/signup/tenant">Explore Listings</Link>
							</Button>
							<Dialog>
								<DialogTrigger asChild>
									<Button
										size="lg"
										variant="outline"
										className="border-2 border-white/30 bg-white/10 backdrop-blur-md text-white hover:bg-white/20 rounded-full px-8 h-14 text-lg font-semibold transition-all"
									>
										List Your Property
									</Button>
								</DialogTrigger>
								<DialogContent className="sm:max-w-md bg-white rounded-3xl">
									<DialogHeader>
										<DialogTitle className="text-center text-2xl font-bold text-primaryBlue-600">
											Become an Owner
										</DialogTitle>
									</DialogHeader>
									<div className="p-4 space-y-4">
										<p className="text-center text-gray-600">Fill your vacancies faster with our premium tools.</p>
										<Button asChild className="w-full h-14 bg-primaryBlue-600 hover:bg-primaryBlue-700 text-white rounded-2xl">
											<Link href="/signup/owner">Start Listing Now</Link>
										</Button>
									</div>
								</DialogContent>
							</Dialog>
						</div>
					</motion.div>
				</div>

				{/* Floating Scroll Indicator */}
				<motion.div 
					className="absolute bottom-10 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2"
					initial={{ opacity: 0 }}
					animate={{ opacity: 1 }}
					transition={{ delay: 1.5 }}
				>
					<span className="text-white/50 text-[10px] uppercase tracking-[0.2em]">Scroll Down</span>
					<div className="w-[1px] h-12 bg-gradient-to-b from-white/50 to-transparent" />
				</motion.div>
			</section>

			{/* Dynamic Property Categories */}
			<section className="py-20 bg-neutral-50 relative overflow-hidden">
				<div className="container mx-auto px-6 relative z-10">
					<div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-6">
						<motion.div
							initial={{ opacity: 0, x: -30 }}
							whileInView={{ opacity: 1, x: 0 }}
							viewport={{ once: true }}
						>
							<h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
								Find Your <span className="text-gradient">Space</span>
							</h2>
							<p className="text-gray-500 max-w-md">
								Explore meticulously curated properties across Ethiopia, tailored to your unique needs and aspirations.
							</p>
						</motion.div>
						
						<div className="flex gap-2 pb-2">
							<Button variant="outline" size="icon" className="rounded-full border-neutral-200" onClick={() => {/* Scroll logic */}}>
								<ChevronLeft className="h-4 w-4" />
							</Button>
							<Button variant="outline" size="icon" className="rounded-full border-neutral-200" onClick={() => {/* Scroll logic */}}>
								<ChevronRight className="h-4 w-4" />
							</Button>
						</div>
					</div>

					<div className="flex gap-6 overflow-x-auto pb-8 snap-x no-scrollbar">
						{[
							{ name: "Apartment", icon: <Building2 className="h-6 w-6" />, count: "250+ Listings" },
							{ name: "House", icon: <Home className="h-6 w-6" />, count: "180+ Listings" },
							{ name: "Condo", icon: <Building2 className="h-6 w-6" />, count: "120+ Listings" },
							{ name: "Office", icon: <Building2 className="h-6 w-6" />, count: "90+ Listings" },
							{ name: "Villa", icon: <Home className="h-6 w-6" />, count: "45+ Listings" },
							{ name: "Shop", icon: <Store className="h-6 w-6" />, count: "75+ Listings" },
						].map((item, index) => (
							<motion.div
								key={item.name}
								initial={{ opacity: 0, y: 20 }}
								whileInView={{ opacity: 1, y: 0 }}
								viewport={{ once: true }}
								transition={{ delay: index * 0.1 }}
								whileHover={{ y: -8 }}
								className="flex-shrink-0 w-48 h-56 snap-center"
							>
								<button
									onClick={() => setFilterType(item.name.toLowerCase())}
									className={`w-full h-full p-8 rounded-[2rem] flex flex-col items-center justify-center transition-all duration-500 text-center group ${
										filterType === item.name.toLowerCase()
											? "bg-primaryBlue-600 text-white shadow-premium"
											: "bg-white border border-neutral-100 text-gray-600 hover:border-primaryBlue-200"
									}`}
								>
									<div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 transition-colors ${
										filterType === item.name.toLowerCase() ? "bg-white/20" : "bg-neutral-50 group-hover:bg-primaryBlue-50"
									}`}>
										{item.icon}
									</div>
									<span className="font-bold text-lg mb-1">{item.name}</span>
									<span className={`text-[10px] uppercase tracking-wider ${
										filterType === item.name.toLowerCase() ? "text-white/70" : "text-gray-400"
									}`}>
										{item.count}
									</span>
								</button>
							</motion.div>
						))}
					</div>
				</div>
			</section>

			{/* Search and Filter Section */}
			{/* Floating Search Hub */}
			<section className="relative z-40 -mt-10 px-6">
				<div className="container mx-auto">
					<motion.div
						initial={{ opacity: 0, y: 20 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						className="glass p-4 rounded-[2.5rem] shadow-2xl border-white/40 max-w-5xl mx-auto"
					>
						<div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
							<div className="md:col-span-5 relative">
								<Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-primaryBlue-600" />
								<Input
									placeholder="Search any location or property..."
									className="pl-12 h-14 rounded-2xl border-none bg-neutral-50 focus:bg-white focus:ring-2 focus:ring-primaryBlue-200 transition-all text-gray-900"
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
								/>
							</div>
							
							<div className="md:col-span-3">
								<Select value={filterType} onValueChange={setFilterType}>
									<SelectTrigger className="h-14 rounded-2xl border-none bg-neutral-50 focus:bg-white text-gray-900 font-medium">
										<SelectValue placeholder="All Properties" />
									</SelectTrigger>
									<SelectContent className="rounded-2xl border-none shadow-xl">
										<SelectItem value="all">Any Type</SelectItem>
										<SelectItem value="apartment">Apartments</SelectItem>
										<SelectItem value="house">Houses</SelectItem>
										<SelectItem value="office">Offices</SelectItem>
										<SelectItem value="villa">Villas</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div className="md:col-span-3">
								<Select value={filterPrice} onValueChange={setFilterPrice}>
									<SelectTrigger className="h-14 rounded-2xl border-none bg-neutral-50 focus:bg-white text-gray-900 font-medium">
										<SelectValue placeholder="Price Range" />
									</SelectTrigger>
									<SelectContent className="rounded-2xl border-none shadow-xl">
										<SelectItem value="all">Any Price</SelectItem>
										<SelectItem value="low">Under 20k ETB</SelectItem>
										<SelectItem value="medium">20k - 35k ETB</SelectItem>
										<SelectItem value="high">35k+ ETB</SelectItem>
									</SelectContent>
								</Select>
							</div>

							<div className="md:col-span-1">
								<Button className="w-full h-14 rounded-2xl bg-primaryBlue-600 hover:bg-primaryBlue-700 shadow-lg group">
									<ArrowRight className="h-6 w-6 text-white group-hover:translate-x-1 transition-transform" />
								</Button>
							</div>
						</div>
					</motion.div>
				</div>
			</section>

			{/* Premium Featured Listings */}
			{featuredProperties.length > 0 && (
				<section ref={featuredRefView} className="py-32 px-6 relative bg-white">
					<div className="container mx-auto">
						<div className="flex flex-col md:flex-row items-center justify-between mb-16 gap-8">
							<motion.div
								initial={{ opacity: 0, y: 20 }}
								whileInView={{ opacity: 1, y: 0 }}
								viewport={{ once: true }}
							>
								<Badge className="bg-primaryBlue-50 text-primaryBlue-600 border-primaryBlue-100 px-4 py-1 mb-4">
									⭐ Curated Luxury
								</Badge>
								<h2 className="text-4xl md:text-5xl font-bold text-gray-900 tracking-tight">
									Featured <span className="text-gradient">Collections</span>
								</h2>
							</motion.div>
							<p className="text-gray-500 max-w-xs text-right hidden md:block">
								Hand-picked premium rentals that redefine the standard of modern living in Addis.
							</p>
						</div>

						<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
							{featuredProperties.map((property, index) => (
								<motion.div
									key={property.id}
									initial={{ opacity: 0, y: 40 }}
									whileInView={{ opacity: 1, y: 0 }}
									viewport={{ once: true }}
									transition={{ delay: index * 0.15, duration: 0.8 }}
									className="group"
								>
									<Card className="overflow-hidden border-none bg-neutral-50 rounded-[2.5rem] hover-lift group">
										<div className="relative h-72 overflow-hidden">
											<motion.img
												src={
													property.images?.[0]
														? property.images[0].startsWith("http")
															? property.images[0]
															: `${backendUrl}${property.images[0]}`
														: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80&w=1000"
												}
												alt={property.title}
												className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
												onError={(e) => {
													(e.currentTarget as HTMLImageElement).src =
														"/default.jpg";
												}}
											/>
											<div className="absolute top-6 left-6 flex gap-2">
												<Badge className="glass text-primaryBlue-600 border-white/50 px-3 py-1 font-bold">
													{property.type}
												</Badge>
											</div>
											<div className="absolute bottom-6 left-6 right-6 flex justify-between items-end">
												<div className="glass px-4 py-2 rounded-2xl text-primaryBlue-600 font-bold">
													{property.price.toLocaleString()} ETB<span className="text-[10px] opacity-60 ml-1">/MO</span>
												</div>
												<Button size="icon" className="rounded-full bg-white text-primaryBlue-600 hover:bg-neutral-100 shadow-xl">
													<Heart className="h-5 w-5" />
												</Button>
											</div>
										</div>
										<CardHeader className="p-8 pb-4">
											<div className="flex justify-between items-start mb-2">
												<h3 className="text-2xl font-bold text-gray-900 group-hover:text-primaryBlue-600 transition-colors">
													{property.title}
												</h3>
												<div className="flex items-center gap-1 bg-yellow-400/10 px-2 py-1 rounded-lg">
													<Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
													<span className="text-xs font-bold text-yellow-700">{property.rating}</span>
												</div>
											</div>
											<div className="flex items-center text-gray-500 text-sm">
												<MapPin className="h-4 w-4 mr-2 text-primaryBlue-400" />
												{property.area}
											</div>
										</CardHeader>
										<CardContent className="p-8 pt-0">
											<div className="flex justify-between border-t border-neutral-200 pt-6">
												<div className="flex gap-4">
													<div className="flex items-center text-gray-600">
														<Bed className="h-4 w-4 mr-2 opacity-60" />
														<span className="text-sm font-semibold">{property.bedrooms}</span>
													</div>
													<div className="flex items-center text-gray-600">
														<Bath className="h-4 w-4 mr-2 opacity-60" />
														<span className="text-sm font-semibold">{property.bathrooms}</span>
													</div>
												</div>
												<Button 
													variant="link" 
													className="text-primaryBlue-600 p-0 h-auto font-bold group-hover:translate-x-1 transition-transform"
													onClick={() => setSelectedProperty(property)}
												>
													Details <ArrowRight className="h-4 w-4 ml-1" />
												</Button>
											</div>
										</CardContent>
									</Card>
								</motion.div>
							))}
						</div>
					</div>
				</section>
			)}

			{/* Main Property Collection */}
			<section ref={allRefView} className="py-24 px-6 bg-neutral-50">
				<div className="container mx-auto">
					<motion.div
						initial={{ opacity: 0, y: 30 }}
						whileInView={{ opacity: 1, y: 0 }}
						viewport={{ once: true }}
						className="text-center mb-16"
					>
						<h2 className="text-3xl md:text-5xl font-bold text-gray-900 mb-4 tracking-tight">
							Explore All <span className="text-gradient">Rentals</span>
						</h2>
						<p className="text-gray-500 max-w-lg mx-auto">
							From cozy studios to expansive family homes, browse our full inventory of verified Ethiopian properties.
						</p>
					</motion.div>

					<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
						{regularProperties.length > 0 ? (
							regularProperties.map((property, index) => (
								<motion.div
									key={property.id}
									initial={{ opacity: 0, scale: 0.95 }}
									whileInView={{ opacity: 1, scale: 1 }}
									viewport={{ once: true }}
									transition={{ delay: index * 0.05 }}
								>
									<Card className="overflow-hidden border-none bg-white rounded-[2rem] hover:shadow-premium transition-all duration-300 group">
										<div className="relative h-60 overflow-hidden">
											<img
												src={
													property.images?.[0]
														? property.images[0].startsWith("http")
															? property.images[0]
															: `${backendUrl}${property.images[0]}`
														: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&q=80&w=1000"
												}
												alt={property.title}
												className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
												onError={(e) => {
													(e.currentTarget as HTMLImageElement).src =
														"/default.jpg";
												}}
											/>
											<div className="absolute bottom-4 right-4">
												<Badge className="bg-white/90 text-primaryBlue-600 font-bold px-3 py-1 rounded-xl shadow-lg border-none">
													{property.price.toLocaleString()} ETB
												</Badge>
											</div>
										</div>
										<CardHeader className="p-6">
											<div className="flex justify-between items-center mb-1">
												<h4 className="text-xl font-bold text-gray-900 group-hover:text-primaryBlue-600 transition-colors truncate">
													{property.title}
												</h4>
												<Badge variant="outline" className="text-[10px] uppercase tracking-tighter border-neutral-200">
													{property.type}
												</Badge>
											</div>
											<div className="flex items-center text-gray-400 text-xs">
												<MapPin className="h-3 w-3 mr-1" />
												{property.area}
											</div>
										</CardHeader>
										<CardContent className="p-6 pt-0">
											<div className="flex items-center gap-4 mb-4">
												<div className="flex items-center text-gray-600 text-sm">
													<Bed className="h-4 w-4 mr-1 opacity-40" />
													{property.bedrooms}
												</div>
												<div className="flex items-center text-gray-600 text-sm">
													<Bath className="h-4 w-4 mr-1 opacity-40" />
													{property.bathrooms}
												</div>
												<div className="flex items-center gap-1 ml-auto">
													<Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
													<span className="text-xs font-bold text-gray-700">{property.rating}</span>
												</div>
											</div>
											<Button 
												className="w-full rounded-xl bg-neutral-50 text-gray-900 hover:bg-primaryBlue-600 hover:text-white border-none transition-all font-bold"
												onClick={() => setSelectedProperty(property)}
											>
												View Listing
											</Button>
										</CardContent>
									</Card>
								</motion.div>
							))
						) : (
							<div className="col-span-full py-20 text-center">
								<div className="bg-white p-12 rounded-[3rem] shadow-sm max-w-md mx-auto">
									<Search className="h-12 w-12 text-neutral-200 mx-auto mb-4" />
									<h3 className="text-xl font-bold text-gray-900 mb-2">No Properties Found</h3>
									<p className="text-gray-500">Try adjusting your filters or searching for a different location.</p>
								</div>
							</div>
						)}
					</div>
				</div>
			</section>

			{/* Testimonial Section */}
			<section className="py-12 px-4 bg-neutral-50 relative overflow-hidden z-10">
				<motion.div
					style={{ y: useTransform(scrollY, [0, 1200], [0, 250]) }}
					className="absolute inset-0 bg-[url('https://images.pexels.com/photos/276724/pexels-photo-276724.jpeg?auto=compress&cs=tinysrgb&w=800')] bg-cover bg-center opacity-10"
				/>
				<div className="relative container mx-auto">
					<motion.div
						initial={{ opacity: 0, scale: 0.95 }}
						animate={{
							opacity: ctaInView ? 1 : 0,
							scale: ctaInView ? 1 : 0.95,
						}}
						transition={{ duration: 0.8, ease: "easeOut" }}
					>
						<h2 className="text-xl sm:text-2xl font-bold text-center mb-6 text-gray-900">
							What Our Users Say
						</h2>
						<div className="flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory">
							{testimonials.map((testimonial, index) => (
								<motion.div
									key={index}
									initial={{ opacity: 0, x: 100 }}
									animate={{
										opacity: ctaInView ? 1 : 0,
										x: ctaInView ? 0 : 100,
									}}
									transition={{
										duration: 0.7,
										delay: index * 0.2,
										ease: "easeOut",
									}}
									whileHover={{ scale: 1.02 }}
									className="flex-shrink-0 w-64 sm:w-72 snap-center"
								>
									<Card className="bg-white/95 p-4 shadow-md border-border">
										<div className="flex items-center space-x-3 mb-3">
											<img
												src={testimonial.image}
												alt={testimonial.name}
												className="w-10 h-10 rounded-full object-cover"
											/>
											<div>
												<p className="font-semibold text-sm text-gray-900">
													{testimonial.name}
												</p>
												<p className="text-xs text-gray-600">
													{testimonial.role}
												</p>
											</div>
										</div>
										<p className="text-gray-700 text-sm italic">
											"{testimonial.text}"
										</p>
									</Card>
								</motion.div>
							))}
						</div>
					</motion.div>
				</div>
			</section>

			{/* Stats CTA Section */}
			<section
				ref={ctaRefView}
				className="py-12 px-4 bg-primaryBlue-500 text-white"
			>
				<div className="container mx-auto text-center">
					<motion.div
						initial={{ opacity: 0, y: 50 }}
						animate={{ opacity: ctaInView ? 1 : 0, y: ctaInView ? 0 : 50 }}
						transition={{ duration: 0.8, ease: "easeOut" }}
					>
						<h2 className="text-2xl sm:text-3xl font-bold mb-4">
							Join the Akeray Community
						</h2>
						<p className="text-sm sm:text-base mb-6 max-w-xl mx-auto">
							Connect with thousands of property owners and tenants across
							Ethiopia.
						</p>
						<div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
							{[
								{ value: "1,000+", label: "Properties Listed" },
								{ value: "5,000+", label: "Happy Tenants" },
								{ value: "500+", label: "Verified Owners" },
							].map((stat, index) => (
								<motion.div
									key={index}
									initial={{ opacity: 0, y: 20 }}
									animate={{
										opacity: ctaInView ? 1 : 0,
										y: ctaInView ? 0 : 20,
									}}
									transition={{
										duration: 0.5,
										delay: index * 0.2,
										ease: "easeOut",
									}}
								>
									<p className="text-xl font-bold">{stat.value}</p>
									<p className="text-sm">{stat.label}</p>
								</motion.div>
							))}
						</div>
						<div className="flex flex-col sm:flex-row gap-3 justify-center">
							<Dialog>
								<DialogTrigger asChild>
									<Button
										size="sm"
										variant="outline"
										className="bg-white text-primaryBlue-500 hover:bg-neutral-50 text-base px-6 py-2"
									>
										List Your Property
									</Button>
								</DialogTrigger>
								<DialogContent className="sm:max-w-md bg-white">
									<DialogHeader>
										<DialogTitle className="text-center text-xl font-bold text-primaryBlue-500">
											Become an Owner
										</DialogTitle>
										<DialogDescription className="text-center text-gray-600">
											Start earning from your properties
										</DialogDescription>
									</DialogHeader>
									<Button
										asChild
										className="w-full h-12 bg-primaryBlue-500 hover:bg-primaryBlue-600 text-white"
									>
										<Link
											href="/signup/owner"
											className="flex flex-col items-center"
										>
											<span className="font-semibold">
												Create Owner Account
											</span>
											<span className="text-xs opacity-90">
												List and manage properties
											</span>
										</Link>
									</Button>
								</DialogContent>
							</Dialog>
							<Dialog>
								<DialogTrigger asChild>
									<Button
										size="sm"
										className="bg-white text-primaryBlue-500 hover:bg-neutral-50 text-base px-6 py-2"
									>
										Find a Home
									</Button>
								</DialogTrigger>
								<DialogContent className="sm:max-w-md bg-white">
									<DialogHeader>
										<DialogTitle className="text-center text-xl font-bold text-primaryBlue-500">
											Find Your Home
										</DialogTitle>
										<DialogDescription className="text-center text-gray-600">
											Discover amazing rentals
										</DialogDescription>
									</DialogHeader>
									<Button
										asChild
										className="w-full h-12 bg-primaryBlue-500 hover:bg-primaryBlue-600 text-white"
									>
										<Link
											href="/signup/tenant"
											className="flex flex-col items-center"
										>
											<span className="font-semibold">
												Create Tenant Account
											</span>
											<span className="text-xs opacity-90">
												Start your home search
											</span>
										</Link>
									</Button>
								</DialogContent>
							</Dialog>
						</div>
					</motion.div>
				</div>
			</section>

			{/* Property Details Modal */}
			{selectedProperty && (
				<Dialog
					open={!!selectedProperty}
					onOpenChange={() => setSelectedProperty(null)}
				>
					<DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-lg p-0">
						<div className="bg-neutral-50 p-4">
							<DialogHeader className="flex items-center justify-between">
								<div>
									<DialogTitle className="text-xl sm:text-2xl font-bold text-gray-900">
										{selectedProperty.title}
									</DialogTitle>
									<DialogDescription className="text-sm sm:text-base text-gray-600">
										{selectedProperty.type} • {selectedProperty.area} •{" "}
										{selectedProperty.price.toLocaleString()} ETB/month
									</DialogDescription>
								</div>
								<Button
									variant="ghost"
									className="text-gray-600 hover:text-gray-900"
									onClick={() => setSelectedProperty(null)}
									aria-label="Close dialog"
								>
									<svg
										className="h-5 w-5"
										fill="none"
										viewBox="0 0 24 24"
										stroke="currentColor"
									>
										<path
											strokeLinecap="round"
											strokeLinejoin="round"
											strokeWidth={2}
											d="M6 18L18 6M6 6l12 12"
										/>
									</svg>
								</Button>
							</DialogHeader>
						</div>
						<motion.div
							initial={{ opacity: 0, scale: 0.95 }}
							animate={{ opacity: 1, scale: 1 }}
							transition={{ duration: 0.5, ease: "easeOut" }}
							className="p-4 space-y-4"
						>
							<Tabs defaultValue="overview" className="w-full">
								<TabsList className="grid w-full grid-cols-4 bg-neutral-100 rounded-md p-1">
									<TabsTrigger value="overview" className="rounded-md text-sm">
										Overview
									</TabsTrigger>
									{selectedProperty.units && (
										<TabsTrigger value="units" className="rounded-md text-sm">
											Units
										</TabsTrigger>
									)}
									<TabsTrigger value="gallery" className="rounded-md text-sm">
										Gallery
									</TabsTrigger>
									<TabsTrigger value="contact" className="rounded-md text-sm">
										Contact
									</TabsTrigger>
								</TabsList>
								<TabsContent value="overview" className="mt-4">
									<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
										<div>
											<h3 className="text-base sm:text-lg font-semibold mb-2 text-gray-900">
												Property Details
											</h3>
											<div className="space-y-2 bg-neutral-50 p-3 rounded-lg">
												<div className="flex justify-between text-sm">
													<span className="text-gray-600">Type:</span>
													<span className="font-medium text-gray-900">
														{selectedProperty.type}
													</span>
												</div>
												<div className="flex justify-between text-sm">
													<span className="text-gray-600">Bedrooms:</span>
													<span className="font-medium text-gray-900">
														{selectedProperty.bedrooms || "N/A"}
													</span>
												</div>
												<div className="flex justify-between text-sm">
													<span className="text-gray-600">Bathrooms:</span>
													<span className="font-medium text-gray-900">
														{selectedProperty.bathrooms}
													</span>
												</div>
												<div className="flex justify-between text-sm">
													<span className="text-gray-600">Area:</span>
													<span className="font-medium text-gray-900">
														{selectedProperty.area}
													</span>
												</div>
												<div className="flex justify-between text-sm">
													<span className="text-gray-600">Year Built:</span>
													<span className="font-medium text-gray-900">
														{selectedProperty.yearBuilt}
													</span>
												</div>
												<div className="flex justify-between text-sm">
													<span className="text-gray-600">Lease Terms:</span>
													<span className="font-medium text-gray-900">
														{selectedProperty.leaseTerms}
													</span>
												</div>
												<div className="flex justify-between text-sm">
													<span className="text-gray-600">Rating:</span>
													<div className="flex items-center space-x-1">
														{renderStars(selectedProperty.rating)}
														<span className="text-xs text-gray-600">
															({selectedProperty.reviews} reviews)
														</span>
													</div>
												</div>
											</div>
										</div>
										<div>
											<h3 className="text-base sm:text-lg font-semibold mb-2 text-gray-900">
												Amenities
											</h3>
											<div className="grid grid-cols-2 gap-2 bg-neutral-50 p-3 rounded-lg text-sm">
												{selectedProperty.amenities.map(
													(amenity: string, index: number) => (
														<motion.div
															key={index}
															initial={{ opacity: 0, x: -20 }}
															animate={{ opacity: 1, x: 0 }}
															transition={{
																duration: 0.3,
																delay: index * 0.05,
															}}
															className="flex items-center space-x-1"
														>
															<div className="w-1.5 h-1.5 bg-primaryBlue-500 rounded-full"></div>
															<span className="text-gray-900">{amenity}</span>
														</motion.div>
													),
												)}
											</div>
										</div>
									</div>
									<div className="mt-4">
										<h3 className="text-base sm:text-lg font-semibold mb-2 text-gray-900">
											Description
										</h3>
										<p className="text-gray-600 bg-neutral-50 p-3 rounded-lg text-sm">
											{selectedProperty.description}
										</p>
									</div>
								</TabsContent>
								{selectedProperty.units && (
									<TabsContent value="units" className="mt-4">
										<h3 className="text-base sm:text-lg font-semibold mb-2 text-gray-900">
											Available Units
										</h3>
										<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
											{selectedProperty.units.map(
												(unit: any, index: number) => (
													<motion.div
														key={unit.id || unit.unitId || index}
														initial={{ opacity: 0, y: 20 }}
														animate={{ opacity: 1, y: 0 }}
														transition={{ duration: 0.4, delay: index * 0.1 }}
													>
														<Card className="bg-white/95 border-border shadow-md">
															<CardHeader>
																<CardTitle className="text-base font-semibold">
																	{unit.unitNumber || unit.unitId}:{" "}
																	{unit.unitType || unit.type}
																</CardTitle>
																<Badge
																	variant={
																		unit.status === "Available" ||
																			unit.status === "vacant"
																			? "default"
																			: "destructive"
																	}
																	className={
																		unit.status === "Available" ||
																			unit.status === "vacant"
																			? "bg-secondaryGreen-500"
																			: "bg-error-red-500 text-white text-xs"
																	}
																>
																	{unit.status}
																</Badge>
															</CardHeader>
															<CardContent>
																<div className="space-y-1 text-sm">
																	<div className="flex justify-between">
																		<span className="text-gray-600">Size:</span>
																		<span className="font-medium text-gray-900">
																			{unit.size} m²
																		</span>
																	</div>
																	<div className="flex justify-between">
																		<span className="text-gray-600">
																			Bedrooms:
																		</span>
																		<span className="font-medium text-gray-900">
																			{unit.bedrooms}
																		</span>
																	</div>
																	<div className="flex justify-between">
																		<span className="text-gray-600">
																			Bathrooms:
																		</span>
																		<span className="font-medium text-gray-900">
																			{unit.bathrooms}
																		</span>
																	</div>
																	<div className="flex justify-between">
																		<span className="text-gray-600">Rent:</span>
																		<span className="font-medium text-gray-900">
																			{typeof unit.monthlyRent === "number"
																				? unit.monthlyRent.toLocaleString()
																				: "N/A"}{" "}
																			ETB/month
																		</span>
																	</div>
																	<div className="flex justify-between">
																		<span className="text-gray-600">
																			Sale Price:
																		</span>
																		<span className="font-medium text-gray-900">
																			{typeof unit.salePrice === "number"
																				? unit.salePrice.toLocaleString()
																				: "N/A"}{" "}
																			ETB
																		</span>
																	</div>
																	<div>
																		<span className="text-gray-600">
																			Amenities:
																		</span>
																		<div className="flex flex-wrap gap-1 mt-1">
																			{selectedProperty.amenities.map(
																				(amenity: string, i: number) => (
																					<Badge
																						key={i}
																						variant="outline"
																						className="text-primaryBlue-500 border-primaryBlue-500 text-xs"
																					>
																						{amenity}
																					</Badge>
																				),
																			)}
																		</div>
																	</div>
																</div>
															</CardContent>
														</Card>
													</motion.div>
												),
											)}
										</div>
									</TabsContent>
								)}
								<TabsContent value="gallery" className="mt-4">
									<h3 className="text-base sm:text-lg font-semibold mb-2 text-gray-900">
										Gallery
									</h3>
									<div className="relative">
										<motion.img
											key={currentImageIndex}
											src={
												selectedProperty.images?.[currentImageIndex]
													? selectedProperty.images[
														currentImageIndex
													].startsWith("http")
														? selectedProperty.images[currentImageIndex]
														: `${backendUrl}${selectedProperty.images[currentImageIndex]}`
													: "/default.jpg"
											}
											alt={`${selectedProperty.title} ${currentImageIndex + 1}`}
											className="w-full h-64 sm:h-80 object-cover rounded-lg"
											initial={{ opacity: 0 }}
											animate={{ opacity: 1 }}
											transition={{ duration: 0.3 }}
											whileHover={{ scale: 1.02 }}
										/>
										<Button
											variant="ghost"
											className="absolute top-1/2 left-2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
											onClick={prevImage}
											aria-label="Previous image"
										>
											<ChevronLeft className="h-5 w-5 text-primaryBlue-500" />
										</Button>
										<Button
											variant="ghost"
											className="absolute top-1/2 right-2 transform -translate-y-1/2 bg-white/80 hover:bg-white"
											onClick={nextImage}
											aria-label="Next image"
										>
											<ChevronRight className="h-5 w-5 text-primaryBlue-500" />
										</Button>
										<div className="flex justify-center gap-1 mt-2">
											{selectedProperty.images.map((_: any, index: number) => (
												<motion.button
													key={index}
													className={`w-2 h-2 rounded-full ${index === currentImageIndex
															? "bg-primaryBlue-500"
															: "bg-gray-300"
														}`}
													onClick={() => setCurrentImageIndex(index)}
													whileHover={{ scale: 1.2 }}
													aria-label={`Go to image ${index + 1}`}
												/>
											))}
										</div>
									</div>
								</TabsContent>
								<TabsContent value="contact" className="mt-4">
									<h3 className="text-base sm:text-lg font-semibold mb-2 text-gray-900">
										Contact Representative
									</h3>
									<Card className="bg-neutral-50 p-3">
										<div className="space-y-2 text-sm">
											<div className="flex items-center space-x-2">
												<Users className="h-4 w-4 text-primaryBlue-500" />
												<span className="font-medium text-gray-900">
													{selectedProperty.representative.name}
												</span>
											</div>
											<div className="flex items-center space-x-2">
												<Phone className="h-4 w-4 text-primaryBlue-500" />
												<a
													href={`tel:${selectedProperty.representative.phone}`}
													className="text-gray-900 hover:text-primaryBlue-500"
												>
													{selectedProperty.representative.phone}
												</a>
											</div>
											<div className="flex items-center space-x-2">
												<Mail className="h-4 w-4 text-primaryBlue-500" />
												<a
													href={`mailto:${selectedProperty.representative.email}`}
													className="text-gray-900 hover:text-primaryBlue-500"
												>
													{selectedProperty.representative.email}
												</a>
											</div>
										</div>
									</Card>
								</TabsContent>
							</Tabs>

							<div className="bg-neutral-50 p-3 rounded-lg mt-4">
								<p className="text-gray-600 text-sm">
									Location details and Google Maps available after login/signup.
								</p>
								<Button
									variant="outline"
									className="mt-2 border-primaryBlue-500 hover:bg-neutral-50 text-primaryBlue-500 text-sm"
									asChild
								>
									<Link href="/login">Login to View Location</Link>
								</Button>
							</div>

							<motion.div
								className="sticky bottom-0 bg-white/95 p-3 border-t border-border shadow-md"
								initial={{ opacity: 0, y: 20 }}
								animate={{ opacity: 1, y: 0 }}
								transition={{ duration: 0.3 }}
							>
								<div className="flex flex-col sm:flex-row gap-2 justify-between items-center">
									<div>
										<h3 className="text-base font-bold text-gray-900">
											Interested?
										</h3>
										<p className="text-gray-600 text-sm">
											Sign up or login to contact the owner.
										</p>
									</div>
									<div className="flex gap-2">
										<Button
											className="bg-primaryBlue-500 hover:bg-primaryBlue-600 text-white text-sm py-2"
											onClick={() => setCurrentImageIndex(0)}
										>
											<Eye className="h-3 w-3 mr-1" />
											View Gallery
										</Button>
										<Dialog>
											<DialogTrigger asChild>
												<Button className="bg-primaryBlue-500 hover:bg-primaryBlue-600 text-white text-sm py-2">
													Sign Up to Contact
												</Button>
											</DialogTrigger>
											<DialogContent className="sm:max-w-md bg-white">
												<DialogHeader>
													<DialogTitle className="text-center text-xl font-bold text-primaryBlue-500">
														Join as Tenant
													</DialogTitle>
													<DialogDescription className="text-center text-gray-600">
														Create an account to contact owners
													</DialogDescription>
												</DialogHeader>
												<Button
													asChild
													className="w-full h-12 bg-primaryBlue-500 hover:bg-primaryBlue-600 text-white"
												>
													<Link
														href="/signup/tenant"
														className="flex flex-col items-center"
													>
														<span className="font-semibold">
															Create Tenant Account
														</span>
														<span className="text-xs opacity-90">
															Find your home
														</span>
													</Link>
												</Button>
											</DialogContent>
										</Dialog>
										<Button
											variant="outline"
											className="border-primaryBlue-500 hover:bg-neutral-50 text-primaryBlue-500 text-sm py-2"
											asChild
										>
											<Link href="/login">Login</Link>
										</Button>
										<Button
											variant="ghost"
											className="text-primaryBlue-500 hover:bg-neutral-50"
											aria-label="Save property"
										>
											<Heart className="h-4 w-4" />
										</Button>
									</div>
								</div>
							</motion.div>
						</motion.div>
					</DialogContent>
				</Dialog>
			)}

			{/* Premium Footer */}
			<footer className="bg-white border-t border-neutral-100 pt-24 pb-12 px-6">
				<div className="container mx-auto">
					<div className="grid grid-cols-1 md:grid-cols-12 gap-16 mb-20">
						<div className="md:col-span-4">
							<div className="flex items-center space-x-3 mb-8">
								<div className="w-12 h-12 bg-primaryBlue-600 rounded-2xl flex items-center justify-center shadow-lg">
									<Building2 className="h-6 w-6 text-white" />
								</div>
								<span className="font-bold text-2xl text-gray-900 tracking-tight">Akeray</span>
							</div>
							<p className="text-gray-500 leading-relaxed max-w-sm mb-8">
								The most trusted property management and rental marketplace in Ethiopia. We simplify the journey from search to move-in.
							</p>
							<div className="flex gap-4">
								{/* Social Icons Placeholder */}
								{[1, 2, 3, 4].map(i => (
									<div key={i} className="w-10 h-10 rounded-full bg-neutral-50 border border-neutral-100 cursor-pointer hover:bg-primaryBlue-50 transition-colors" />
								))}
							</div>
						</div>

						<div className="md:col-span-2">
							<h4 className="font-bold text-gray-900 mb-8 uppercase text-xs tracking-widest">Solutions</h4>
							<ul className="space-y-4">
								<li><Link href="/signup/tenant" className="text-gray-500 hover:text-primaryBlue-600 transition-colors text-sm">Find a Home</Link></li>
								<li><Link href="/signup/owner" className="text-gray-500 hover:text-primaryBlue-600 transition-colors text-sm">List Property</Link></li>
								<li><Link href="#" className="text-gray-500 hover:text-primaryBlue-600 transition-colors text-sm">Commercial Search</Link></li>
							</ul>
						</div>

						<div className="md:col-span-2">
							<h4 className="font-bold text-gray-900 mb-8 uppercase text-xs tracking-widest">Company</h4>
							<ul className="space-y-4">
								<li><Link href="#" className="text-gray-500 hover:text-primaryBlue-600 transition-colors text-sm">About Us</Link></li>
								<li><Link href="#" className="text-gray-500 hover:text-primaryBlue-600 transition-colors text-sm">Contact</Link></li>
								<li><Link href="#" className="text-gray-500 hover:text-primaryBlue-600 transition-colors text-sm">Support</Link></li>
							</ul>
						</div>

						<div className="md:col-span-4">
							<h4 className="font-bold text-gray-900 mb-8 uppercase text-xs tracking-widest">Subscribe</h4>
							<p className="text-gray-500 text-sm mb-6">Receive curated property listings directly in your inbox.</p>
							<div className="relative">
								<Input 
									placeholder="your@email.com" 
									className="h-14 rounded-2xl bg-neutral-50 border-none pr-14 focus:bg-white transition-all shadow-sm"
								/>
								<Button className="absolute right-1.5 top-1.5 h-11 w-11 rounded-xl bg-primaryBlue-600 hover:bg-primaryBlue-700 shadow-md p-0">
									<ArrowRight className="h-5 w-5 text-white" />
								</Button>
							</div>
						</div>
					</div>

					<div className="pt-12 border-t border-neutral-100 flex flex-col md:flex-row justify-between items-center gap-6 text-gray-400 text-xs">
						<p>© 2025 Akeray Property Management. All rights reserved.</p>
						<div className="flex gap-10">
							<Link href="#" className="hover:text-primaryBlue-600">Privacy Policy</Link>
							<Link href="#" className="hover:text-primaryBlue-600">Terms of Service</Link>
						</div>
					</div>
				</div>
			</footer>
		</div>
	);
}
