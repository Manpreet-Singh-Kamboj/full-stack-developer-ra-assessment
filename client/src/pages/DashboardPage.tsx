import { ChartPie, CircleAlert } from "lucide-react";
import { Pie, PieChart } from "recharts";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { useApi } from "@/hooks/use-api";
import { formatDuration } from "@/lib/labels";
import type { TaskForecast, TaskStats } from "@/types";

const chartConfig = {
  completed: { label: "Completed", theme: { light: "#2a78d6", dark: "#3987e5" } },
  pending: { label: "Pending", theme: { light: "#eb6834", dark: "#d95926" } },
} satisfies ChartConfig;

export default function DashboardPage() {
  const stats = useApi<TaskStats>("/stats");
  const forecast = useApi<TaskForecast>("/forecast");

  if (stats.loading) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }

  if (stats.error || !stats.data) {
    return (
      <Alert variant="destructive">
        <CircleAlert />
        <AlertTitle>Couldn't load your stats</AlertTitle>
        <AlertDescription>{stats.error}</AlertDescription>
      </Alert>
    );
  }

  const { total, completed, pending, averageCompletionTimeHours } = stats.data;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  const statCards = [
    { title: "Total tasks", value: total, note: "All tasks you've created" },
    { title: "Completed", value: completed, note: `${completionRate}% of all tasks` },
    { title: "Pending", value: pending, note: "To do or in progress" },
    { title: "Avg. completion time", value: formatDuration(averageCompletionTimeHours), note: "From created to done" },
  ];

  const chartData = [
    { status: "completed", count: completed, fill: "var(--color-completed)" },
    { status: "pending", count: pending, fill: "var(--color-pending)" },
  ].filter((slice) => slice.count > 0);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-muted-foreground">An overview of how your tasks are going.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((card) => (
          <Card key={card.title}>
            <CardHeader>
              <CardDescription>{card.title}</CardDescription>
              <CardTitle className="text-3xl tabular-nums">{card.value}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{card.note}</CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Completed vs pending</CardTitle>
            <CardDescription>Share of your tasks that are done</CardDescription>
          </CardHeader>
          <CardContent>
            {total === 0 ? (
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <ChartPie />
                  </EmptyMedia>
                  <EmptyTitle>No tasks yet</EmptyTitle>
                  <EmptyDescription>Create a task and your chart will show up here.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <ChartContainer config={chartConfig} className="mx-auto aspect-square max-h-72">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="status" hideLabel />} />
                  <Pie
                    data={chartData}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={60}
                    stroke="var(--background)"
                    strokeWidth={2}
                  />
                  <ChartLegend content={<ChartLegendContent nameKey="status" />} />
                </PieChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Next 7 days</CardTitle>
            <CardDescription>How many tasks you're likely to complete</CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            {forecast.loading && <Skeleton className="h-24" />}
            {forecast.error && <p className="text-sm text-destructive">{forecast.error}</p>}
            {forecast.data && (
              <div className="flex flex-col gap-2">
                <p className="text-5xl font-semibold tabular-nums">{forecast.data.predictedNext7Days}</p>
                <p className="text-sm text-muted-foreground">
                  You completed {forecast.data.completedLast28Days}{" "}
                  {forecast.data.completedLast28Days === 1 ? "task" : "tasks"} in the last 28 days, about{" "}
                  {forecast.data.dailyAverage} per day.
                </p>
              </div>
            )}
          </CardContent>
          {forecast.data && (
            <CardFooter className="text-xs text-muted-foreground">Method: {forecast.data.method}</CardFooter>
          )}
        </Card>
      </div>
    </div>
  );
}
