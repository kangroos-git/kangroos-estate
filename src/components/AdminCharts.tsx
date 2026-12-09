'use client';

import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type { BookingRequest, Plot } from '@/types/domain';

export function AdminCharts({
  plots,
  bookings,
}: {
  plots: Plot[];
  bookings: BookingRequest[];
}) {
  const blockMap = new Map<
    string,
    { block: string; available: number; sold: number; reserved: number }
  >();

  for (const p of plots) {
    const cur = blockMap.get(p.block_name) || {
      block: p.block_name,
      available: 0,
      sold: 0,
      reserved: 0,
    };
    if (p.status === 'available') cur.available += 1;
    else if (p.status === 'sold') cur.sold += 1;
    else if (p.status === 'reserved') cur.reserved += 1;
    blockMap.set(p.block_name, cur);
  }

  const blockData = Array.from(blockMap.values()).sort((a, b) =>
    a.block.localeCompare(b.block)
  );

  const pipelineCounts = [
    'pending',
    'under_review',
    'contacted',
    'negotiation',
    'approved',
    'confirmed',
  ].map((st) => ({
    status: st.replace('_', ' '),
    count: bookings.filter((b) => b.status === st).length,
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="border border-zinc-200 bg-white p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          Inventory Distribution
        </p>
        <h3 className="mt-1 font-serif text-2xl text-zinc-950">
          Plots by Block (Available vs Sold vs Reserved)
        </h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={blockData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
              <XAxis dataKey="block" tick={{ fontSize: 11, fill: '#52525B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#52525B' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#09090B',
                  border: 'none',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="available" stackId="a" fill="#18181B" name="Available" />
              <Bar dataKey="reserved" stackId="a" fill="#A1A1AA" name="Reserved" />
              <Bar dataKey="sold" stackId="a" fill="#E4E4E7" name="Sold" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="border border-zinc-200 bg-white p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-zinc-400">
          CRM Conversion Funnel
        </p>
        <h3 className="mt-1 font-serif text-2xl text-zinc-950">
          Booking Requests by Stage
        </h3>
        <div className="mt-4 h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pipelineCounts}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E4E4E7" />
              <XAxis dataKey="status" tick={{ fontSize: 10, fill: '#52525B' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#52525B' }} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#09090B',
                  border: 'none',
                  color: '#FFFFFF',
                  fontSize: '12px',
                }}
              />
              <Bar dataKey="count" fill="#09090B" name="Requests" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
