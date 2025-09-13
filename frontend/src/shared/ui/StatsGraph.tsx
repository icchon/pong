import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

export const StatsGraph = ({ data, labels }: { data: number[], labels: string[] }) => {
  const chartData = {
    labels,
    datasets: [
      {
        label: "Rating",
        data,
        borderColor: "#00ffdd",
        tension: 0.1,
      },
    ],
  };

  const options = {
    responsive: true,
    plugins: {
      legend: {
        position: "top" as const,
      },
      title: {
        display: true,
        text: "User Rating Over Time",
      },
    },
  };

  return <Line options={options} data={chartData} />;
};
