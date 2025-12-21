import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface ClassAnalyticsChartProps {
    data: {
        username: string;
        xp: number;
        streak: number;
    }[];
}

export function ClassAnalyticsChart({ data }: ClassAnalyticsChartProps) {
    // Sort data by XP for better visualization
    const sortedData = [...data].sort((a, b) => b.xp - a.xp).slice(0, 10); // Top 10

    return (
        <div className="h-64 w-full bg-black/20 rounded-xl p-4 border border-white/5">
            <h3 className="text-sm font-bold text-gray-400 mb-4 uppercase tracking-wider">Top Performers (XP)</h3>
            <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sortedData}>
                    <XAxis
                        dataKey="username"
                        stroke="#6b7280"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                    />
                    <YAxis
                        stroke="#6b7280"
                        fontSize={12}
                        tickLine={false}
                        axisLine={false}
                    />
                    <Tooltip
                        contentStyle={{ backgroundColor: '#111827', border: '1px solid #374151', borderRadius: '8px' }}
                        itemStyle={{ color: '#fff' }}
                        cursor={{ fill: 'rgba(255,255,255,0.05)' }}
                    />
                    <Bar dataKey="xp" radius={[4, 4, 0, 0]}>
                        {sortedData.map((_entry, index) => (
                            <Cell key={`cell-${index}`} fill={index === 0 ? '#10b981' : '#3b82f6'} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
}
