"use client";

import {
	Tabs,
	TabsContent,
	TabsList,
	TabsTrigger,
} from "@lunarisapp/ui/components/tabs";
import type { ReactNode } from "react";

interface DownloadOption {
	label: string;
	content: ReactNode;
}

export function DownloadTabs({
	label,
	options,
	defaultValue,
}: {
	label: string;
	options: readonly DownloadOption[];
	defaultValue: string;
}) {
	return (
		<Tabs className="min-w-0 flex-col gap-3" defaultValue={defaultValue}>
			<TabsList
				activateOnFocus
				aria-label={label}
				className="max-w-full items-stretch gap-1 self-start rounded-xl bg-olive-950/5 p-1 dark:bg-white/5"
			>
				{options.map(({ label }) => (
					<TabsTrigger
						key={label}
						value={label}
						className="h-auto min-h-11 flex-auto rounded-lg px-2 text-xs text-olive-700 whitespace-normal hover:text-olive-950 focus-visible:outline-offset-2 data-active:bg-olive-950 data-active:text-white data-active:hover:text-white sm:px-3 sm:text-sm dark:text-olive-400 dark:hover:text-white dark:data-active:bg-olive-200 dark:data-active:text-olive-950 dark:data-active:hover:text-olive-950 motion-reduce:transition-none"
					>
						{label}
					</TabsTrigger>
				))}
			</TabsList>
			{options.map(({ label, content }) => (
				<TabsContent
					key={label}
					value={label}
					className="min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
				>
					{content}
				</TabsContent>
			))}
		</Tabs>
	);
}
