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
		<Tabs className="min-w-0 flex-col gap-2" defaultValue={defaultValue}>
			<TabsList
				variant="line"
				activateOnFocus
				aria-label={label}
				className="max-w-full items-stretch gap-0 self-start border-b border-olive-950/15 p-0 group-data-horizontal/tabs:h-auto dark:border-white/15"
			>
				{options.map(({ label }) => (
					<TabsTrigger
						key={label}
						value={label}
						className="group/download-tab relative h-auto min-h-9 flex-none rounded-none px-2.5 text-sm whitespace-nowrap text-olive-700 transition-colors hover:text-olive-950 focus-visible:z-10 focus-visible:outline-offset-[-2px] data-active:text-olive-950 after:hidden dark:text-olive-400 dark:hover:text-white dark:data-active:text-white max-sm:min-h-11 [@media(pointer:coarse)]:min-h-11 motion-reduce:transition-none"
					>
						{label}
						<span
							aria-hidden="true"
							className="pointer-events-none absolute inset-x-2.5 -bottom-px h-0.5 bg-current opacity-0 group-data-active/download-tab:opacity-100"
						/>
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
