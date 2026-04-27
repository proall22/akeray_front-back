"use client";

import { useState, useEffect } from "react";
import {
	Settings,
	Save,
	Bell,
	Mail,
	Smartphone,
	Shield,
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
import { Switch } from "@/components/ui/switch";
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import DashboardLayout from "@/components/dashboard-layout";
import { useToast } from "@/hooks/use-toast";
import api from "@/lib/api";

export default function TenantSettingsPage() {
	const [settings, setSettings] = useState({
		emailNotifications: true,
		smsNotifications: true,
		paymentReminders: true,
		maintenanceUpdates: true,
		leaseNotifications: true,
		propertyUpdates: true,
		preferredContactMethod: "sms",
		notificationFrequency: "immediate",
		quietHours: true,
		quietHoursStart: "22:00",
		quietHoursEnd: "08:00",
		propertyAlerts: true,
		priceAlerts: true,
		newListingAlerts: false,
		favoritePropertyUpdates: true,
		profileVisibility: "landlords",
		contactInfoVisible: true,
		allowDirectContact: true,
		shareApplicationHistory: false,
		autoPaymentReminders: true,
		paymentReminderDays: "3",
		preferredPaymentMethod: "bank_transfer",
	});
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState<string | null>(null);
	const { toast } = useToast();

	useEffect(() => {
		const fetchSettings = async () => {
			try {
				setLoading(true);
				const res = await api.get("/tenant/settings");
				if (res.data) {
					setSettings((prev) => ({ ...prev, ...res.data }));
				}
			} catch (err: any) {
				console.error(err);
				setError("Failed to load settings");
			} finally {
				setLoading(false);
			}
		};
		fetchSettings();
	}, []);

	const handleSave = async () => {
		try {
			await api.post("/tenant/settings", settings);
			toast({
				title: "Settings Saved Successfully",
				description: "Your preferences have been updated",
			});
		} catch (err: any) {
			console.error(err);
			toast({
				title: "Error",
				description: "Failed to save settings",
				variant: "destructive",
			});
		}
	};

	if (loading) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Settings className="h-12 w-12 text-gray-600 animate-spin" />
					<p className="mt-4 text-sm text-gray-600">Loading settings...</p>
				</div>
			</DashboardLayout>
		);
	}

	if (error) {
		return (
			<DashboardLayout>
				<div className="flex flex-col items-center justify-center h-[50vh]">
					<Settings className="h-12 w-12 text-gray-600" />
					<p className="mt-4 text-sm text-red-600">{error}</p>
				</div>
			</DashboardLayout>
		);
	}

	return (
		<DashboardLayout>
			<div className="space-y-4 p-4">
				{/* Header */}
				<div>
					<div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
						<div>
							<h1 className="text-lg font-semibold text-gray-900">
								Tenant Settings
							</h1>
							<p className="text-sm text-gray-600">
								Manage your tenant preferences and notifications
							</p>
							<p className="text-xs text-gray-500">
								Customize how you receive updates about your rentals
							</p>
						</div>
						<Button
							onClick={handleSave}
							variant="outline"
							className="border-emerald-300 hover:bg-emerald-50 text-sm"
						>
							<Save className="h-4 w-4 mr-2" />
							Save Settings
						</Button>
					</div>
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
					{/* Notification Settings */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<Bell className="h-5 w-5 text-blue-600" />
								<span>Notification Settings</span>
							</CardTitle>
							<CardDescription>
								Manage how you receive notifications
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-3 p-3">
							<div className="flex items-center justify-between p-2 rounded-lg bg-blue-50 border border-blue-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										Email Notifications
									</Label>
									<p className="text-xs text-gray-500">
										Receive notifications via email
									</p>
								</div>
								<Switch
									checked={settings.emailNotifications}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, emailNotifications: checked })
									}
								/>
							</div>
							<div className="flex items-center justify-between p-2 rounded-lg bg-blue-50 border border-blue-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										SMS Notifications
									</Label>
									<p className="text-xs text-gray-500">
										Receive notifications via SMS
									</p>
								</div>
								<Switch
									checked={settings.smsNotifications}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, smsNotifications: checked })
									}
								/>
							</div>
							<div className="flex items-center justify-between p-2 rounded-lg bg-blue-50 border border-blue-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										Payment Reminders
									</Label>
									<p className="text-xs text-gray-500">
										Get reminders for upcoming payments
									</p>
								</div>
								<Switch
									checked={settings.paymentReminders}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, paymentReminders: checked })
									}
								/>
							</div>
							<div className="flex items-center justify-between p-2 rounded-lg bg-blue-50 border border-blue-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										Maintenance Updates
									</Label>
									<p className="text-xs text-gray-500">
										Get updates on maintenance requests
									</p>
								</div>
								<Switch
									checked={settings.maintenanceUpdates}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, maintenanceUpdates: checked })
									}
								/>
							</div>
							<div className="flex items-center justify-between p-2 rounded-lg bg-blue-50 border border-blue-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										Lease Notifications
									</Label>
									<p className="text-xs text-gray-500">
										Get notified about lease updates
									</p>
								</div>
								<Switch
									checked={settings.leaseNotifications}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, leaseNotifications: checked })
									}
								/>
							</div>
						</CardContent>
					</Card>

					{/* Property Preferences */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<Home className="h-5 w-5 text-emerald-600" />
								<span>Property Preferences</span>
							</CardTitle>
							<CardDescription>
								Configure property search and alert preferences
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-3 p-3">
							<div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50 border border-emerald-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										Property Alerts
									</Label>
									<p className="text-xs text-gray-500">
										Get alerts for new properties matching your criteria
									</p>
								</div>
								<Switch
									checked={settings.propertyAlerts}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, propertyAlerts: checked })
									}
								/>
							</div>
							<div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50 border border-emerald-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										Price Alerts
									</Label>
									<p className="text-xs text-gray-500">
										Get notified about price changes
									</p>
								</div>
								<Switch
									checked={settings.priceAlerts}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, priceAlerts: checked })
									}
								/>
							</div>
							<div className="flex items-center justify-between p-2 rounded-lg bg-emerald-50 border border-emerald-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										New Listing Alerts
									</Label>
									<p className="text-xs text-gray-500">
										Get notified about new property listings
									</p>
								</div>
								<Switch
									checked={settings.newListingAlerts}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, newListingAlerts: checked })
									}
								/>
							</div>
							<div className="space-y-2">
								<Label
									htmlFor="preferredPaymentMethod"
									className="text-sm font-medium text-gray-700"
								>
									Preferred Payment Method
								</Label>
								<Select
									value={settings.preferredPaymentMethod}
									onValueChange={(value) =>
										setSettings({ ...settings, preferredPaymentMethod: value })
									}
								>
									<SelectTrigger className="h-10 border-gray-200">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="bank_transfer">Bank Transfer</SelectItem>
										<SelectItem value="mobile_money">Mobile Money</SelectItem>
										<SelectItem value="cash">Cash</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label
									htmlFor="paymentReminderDays"
									className="text-sm font-medium text-gray-700"
								>
									Payment Reminder (Days Before Due)
								</Label>
								<Input
									id="paymentReminderDays"
									type="number"
									value={settings.paymentReminderDays}
									onChange={(e) =>
										setSettings({
											...settings,
											paymentReminderDays: e.target.value,
										})
									}
									className="h-10 border-gray-200"
								/>
							</div>
						</CardContent>
					</Card>

					{/* Privacy Settings */}
					<Card className="border border-gray-200 hover:shadow-md transition-shadow duration-200">
						<CardHeader>
							<CardTitle className="flex items-center space-x-2 text-base">
								<Shield className="h-5 w-5 text-red-600" />
								<span>Privacy & Security</span>
							</CardTitle>
							<CardDescription>
								Control your privacy and data sharing preferences
							</CardDescription>
						</CardHeader>
						<CardContent className="space-y-3 p-3">
							<div className="space-y-2">
								<Label
									htmlFor="profileVisibility"
									className="text-sm font-medium text-gray-700"
								>
									Profile Visibility
								</Label>
								<Select
									value={settings.profileVisibility}
									onValueChange={(value) =>
										setSettings({ ...settings, profileVisibility: value })
									}
								>
									<SelectTrigger className="h-10 border-gray-200">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="landlords">Landlords Only</SelectItem>
										<SelectItem value="public">Public</SelectItem>
										<SelectItem value="private">Private</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="flex items-center justify-between p-2 rounded-lg bg-red-50 border border-red-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										Contact Info Visible
									</Label>
									<p className="text-xs text-gray-500">
										Show contact information to landlords
									</p>
								</div>
								<Switch
									checked={settings.contactInfoVisible}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, contactInfoVisible: checked })
									}
								/>
							</div>
							<div className="flex items-center justify-between p-2 rounded-lg bg-red-50 border border-red-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										Allow Direct Contact
									</Label>
									<p className="text-xs text-gray-500">
										Allow landlords to contact you directly
									</p>
								</div>
								<Switch
									checked={settings.allowDirectContact}
									onCheckedChange={(checked) =>
										setSettings({ ...settings, allowDirectContact: checked })
									}
								/>
							</div>
							<div className="flex items-center justify-between p-2 rounded-lg bg-red-50 border border-red-100">
								<div className="space-y-0.5">
									<Label className="text-sm font-medium text-gray-700">
										Share Application History
									</Label>
									<p className="text-xs text-gray-500">
										Share rental history with potential landlords
									</p>
								</div>
								<Switch
									checked={settings.shareApplicationHistory}
									onCheckedChange={(checked) =>
										setSettings({
											...settings,
											shareApplicationHistory: checked,
										})
									}
								/>
							</div>
						</CardContent>
					</Card>
				</div>

				{/* Action Buttons */}
				<div className="flex justify-end space-x-2">
					<Button
						variant="outline"
						className="border-gray-300 hover:bg-gray-50 text-sm"
					>
						Reset to Default
					</Button>
					<Button
						onClick={handleSave}
						variant="outline"
						className="border-emerald-300 hover:bg-emerald-50 text-sm"
					>
						<Save className="h-4 w-4 mr-2" />
						Save Settings
					</Button>
				</div>
			</div>
		</DashboardLayout>
	);
}
