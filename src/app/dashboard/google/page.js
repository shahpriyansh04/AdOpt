import Link from "next/link";
import { ArrowLeft, Sparkles } from "lucide-react";

export default function GooglePage() {
    return (
        <div className="w-full min-h-[calc(100vh-4rem)] flex items-center justify-center">
            <div className="max-w-2xl mx-auto px-6 py-12 text-center">
                {/* Animated Background Elements */}
                <div className="relative">
                    <div className="absolute inset-0 flex items-center justify-center">
                        <div className="absolute w-96 h-96 bg-gradient-to-r from-chart-4/20 to-chart-1/20 rounded-full blur-3xl animate-pulse"></div>
                    </div>

                    {/* Main Content */}
                    <div className="relative z-10">
                        {/* Icon */}
                        <div className="flex justify-center mb-6">
                            <div className="relative">
                                <div className="absolute inset-0 bg-gradient-to-r from-chart-4 to-chart-1 rounded-full blur-xl opacity-50"></div>
                                <div className="relative bg-gradient-to-r from-chart-4 to-chart-1 p-6 rounded-full">
                                    <Sparkles className="w-12 h-12 text-primary-foreground" />
                                </div>
                            </div>
                        </div>

                        {/* Title */}
                        <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-chart-4 via-chart-1 to-chart-5 bg-clip-text text-transparent">
                            Coming Soon
                        </h1>

                        {/* Subtitle */}
                        <p className="text-xl text-muted-foreground mb-8">
                            Google Ads Integration
                        </p>

                        {/* Description */}
                        <div className="bg-card border rounded-xl p-8 mb-8 shadow-lg">
                            <p className="text-base text-foreground leading-relaxed mb-4">
                                We're building something amazing! Our Google Ads integration feature is under development.
                            </p>
                            <p className="text-sm text-muted-foreground">
                                This page will allow you to configure and deploy your selected ad campaigns directly to Google Ads.
                            </p>
                        </div>

                        {/* Features Preview */}
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                            <div className="bg-card border rounded-lg p-4">
                                <div className="text-2xl mb-2">📊</div>
                                <div className="text-sm font-semibold">Campaign Management</div>
                            </div>
                            <div className="bg-card border rounded-lg p-4">
                                <div className="text-2xl mb-2">🎯</div>
                                <div className="text-sm font-semibold">Target Optimization</div>
                            </div>
                            <div className="bg-card border rounded-lg p-4">
                                <div className="text-2xl mb-2">📈</div>
                                <div className="text-sm font-semibold">Performance Tracking</div>
                            </div>
                        </div>

                        {/* Back Button */}
                        <Link
                            href="/dashboard/new"
                            className="inline-flex items-center justify-center gap-2 rounded-md bg-secondary px-6 py-3 text-sm font-medium text-foreground hover:opacity-90 transition-all"
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Back to Ad Creation
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

