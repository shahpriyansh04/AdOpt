import Link from "next/link";
import { Megaphone } from "lucide-react";

export default function Page() {
    return (
        <div className="w-full">
            <div className="flex h-[calc(100vh-4rem)] w-full items-center justify-center">
                <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border border-dashed bg-card p-10 text-center">
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-secondary">
                        <Megaphone className="h-7 w-7 text-muted-foreground" />
                    </div>
                    <h1 className="mt-5 text-3xl font-semibold tracking-tight">No ads yet</h1>
                    <p className="mt-2 max-w-md text-sm text-muted-foreground">
                        When you create ads, they will show up here. Start with your first one below.
                    </p>
                    <div className="mt-6">
                        <Link
                            href="/dashboard/new"
                            className="inline-flex items-center justify-center rounded-md bg-secondary px-5 py-3 text-sm font-medium text-foreground hover:opacity-90"
                        >
                            Create your first ad
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}


