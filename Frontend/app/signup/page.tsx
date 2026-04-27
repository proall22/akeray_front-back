"use client";

import { Building2, Users, ArrowRight, CheckCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from "@/components/ui/card";
import Link from "next/link";

export default function SignupRoleSelection() {
	return (
		<div className="min-h-screen bg-background flex items-center justify-center p-2 sm:p-4">
			<div className="w-full max-w-2xl space-y-6">
				{/* Header */}
				<div className="text-center">
					<div className="mx-auto w-16 h-16 bg-primaryBlue-500 rounded-xl flex items-center justify-center shadow-md mb-4 relative">
						<Building2 className="h-8 w-8 text-white" />
						<div className="absolute -top-1 -right-1 w-6 h-6 bg-yellow-400 rounded-full flex items-center justify-center">
							<span className="text-xs font-bold text-gray-800">A</span>
						</div>
					</div>
					<h1 className="text-xl sm:text-2xl font-bold text-primaryBlue-600 mb-2">
						Join Akeray Community
					</h1>
					<p className="text-sm sm:text-base text-foreground/80 mb-1">
						Choose how you'd like to get started
					</p>
					<p className="text-xs sm:text-sm text-muted-foreground">
						Select your role to create the right account for your needs
					</p>
				</div>

				{/* Role Selection Cards */}
				<div className="grid grid-cols-1 gap-4">
					{/* Property Owner Card */}
					<Card className="bg-card border-border hover:shadow-xl transition-all duration-300">
						<CardHeader className="text-center pb-4">
							<div className="mx-auto w-16 h-16 bg-primaryBlue-500 rounded-lg flex items-center justify-center shadow-md mb-3">
								<Building2 className="h-8 w-8 text-white" />
							</div>
							<CardTitle className="text-lg sm:text-xl font-bold text-foreground">
								Property Owner
							</CardTitle>
							<CardDescription className="text-muted-foreground text-sm sm:text-base">
								List and manage your properties to earn rental income
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="space-y-2">
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-gray-700 text-sm">
										List unlimited properties
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-gray-700 text-sm">
										Manage tenants and leases
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-foreground/80 text-sm">
										Track payments and income
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-gray-700 text-sm">
										Professional property management tools
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-gray-700 text-sm">
										Featured listing opportunities
									</span>
								</div>
							</div>

							<div className="bg-muted p-3 rounded-xl border border-border">
								<h4 className="font-bold text-primaryBlue-700 mb-1 text-sm">
									Perfect for:
								</h4>
								<p className="text-primaryBlue-800 text-xs sm:text-sm leading-relaxed opacity-90">
									Property investors, landlords, and real estate professionals
									looking to maximize their rental income
								</p>
							</div>

							<Button
								asChild
								className="w-full h-10 bg-primaryBlue-500 hover:bg-primaryBlue-600 text-white text-sm font-medium"
							>
								<Link
									href="/signup/owner"
									className="flex items-center justify-center"
								>
									<span>Join as Property Owner</span>
									<ArrowRight className="ml-1 h-4 w-4" />
								</Link>
							</Button>
						</CardContent>
					</Card>

					{/* Tenant Card */}
					<Card className="bg-card border-border hover:shadow-xl transition-all duration-300">
						<CardHeader className="text-center pb-4">
							<div className="mx-auto w-16 h-16 bg-primaryBlue-500 rounded-lg flex items-center justify-center shadow-md mb-3">
								<Users className="h-8 w-8 text-white" />
							</div>
							<CardTitle className="text-lg sm:text-xl font-bold text-foreground">
								Tenant
							</CardTitle>
							<CardDescription className="text-muted-foreground text-sm sm:text-base">
								Find and rent your perfect home with ease
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-4">
							<div className="space-y-2">
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-gray-700 text-sm">
										Browse verified properties
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-gray-700 text-sm">
										Direct contact with property owners
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-gray-700 text-sm">
										Online payment and lease management
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-gray-700 text-sm">
										Maintenance request system
									</span>
								</div>
								<div className="flex items-center space-x-2">
									<CheckCircle className="h-4 w-4 text-primaryBlue-500" />
									<span className="text-gray-700 text-sm">
										Save favorite properties
									</span>
								</div>
							</div>

							<div className="bg-neutral-50 p-2 rounded-lg border border-neutral-200">
								<h4 className="font-semibold text-primaryBlue-700 mb-1 text-sm">
									Perfect for:
								</h4>
								<p className="text-primaryBlue-700 text-xs sm:text-sm">
									Individuals and families looking for apartments, houses, or
									commercial spaces to rent
								</p>
							</div>

							<Button
								asChild
								variant="outline"
								className="w-full h-10 border-primaryBlue-500 hover:bg-neutral-50 text-primaryBlue-500 text-sm font-medium"
							>
								<Link
									href="/signup/tenant"
									className="flex items-center justify-center"
								>
									<span>Join as Tenant</span>
									<ArrowRight className="ml-1 h-4 w-4" />
								</Link>
							</Button>
						</CardContent>
					</Card>
				</div>

				{/* Already have account */}
				<div className="text-center space-y-3">
					<p className="text-muted-foreground text-sm">Already have an account?</p>
					<Button
						variant="outline"
						asChild
						className="border-primaryBlue-500 hover:bg-neutral-50 text-sm"
					>
						<Link href="/login">Sign In to Your Account</Link>
					</Button>
					<Button
						variant="ghost"
						asChild
						className="text-muted-foreground hover:text-foreground text-sm"
					>
						<Link href="/">Home</Link>
					</Button>
				</div>

				{/* Admin Note */}
				<div className="text-center text-xs text-gray-500">
					{/* <p><strong>Note:</strong> Admin accounts are created by existing administrators only. Contact support if you need administrative access.</p> */}
				</div>
			</div>
		</div>
	);
}
