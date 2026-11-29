export type StationStatus = 'running' | 'waiting' | 'fault';

export interface Station {
  id: string;
  name: string;
  description: string;
  cycleTime: number;
  status: StationStatus;
}

export interface AssemblyLineResult {
  stations: Station[];
  workInProgress: number;
  estimatedFinishTime: number;
  stationUtilization: Record<string, number>;
}

const DEFAULT_STATIONS: Array<{ id: string; name: string; description: string }> = [
  { id: 'loading', name: '上料', description: '毛坯件上料与定位' },
  { id: 'gear_assembly', name: '齿轮装配', description: '大小齿轮安装到轴系' },
  { id: 'shaft_assembly', name: '轴系装配', description: '轴、轴承、键连接装配' },
  { id: 'housing', name: '箱体合盖', description: '箱体合盖与螺栓紧固' },
  { id: 'run_in', name: '跑合试验', description: '空载跑合与噪声检测' },
  { id: 'paint', name: '喷漆', description: '表面喷漆与烘干' },
  { id: 'inspection', name: '检测出厂', description: '出厂检测与包装' },
];

export function computeAssemblyLine(complexity: number): AssemblyLineResult {
  const baseCycle = 30;
  const stations: Station[] = DEFAULT_STATIONS.map((s) => ({
    ...s,
    cycleTime: baseCycle + complexity * 10,
    status: 'running' as StationStatus,
  }));

  const workInProgress = Math.min(7, Math.max(1, Math.round(complexity * 2)));
  const totalCycle = stations.reduce((sum, s) => sum + s.cycleTime, 0);
  const estimatedFinishTime = totalCycle * workInProgress / 7;
  const stationUtilization: Record<string, number> = {};
  stations.forEach((s) => {
    stationUtilization[s.id] = Math.min(1, s.cycleTime / (totalCycle / stations.length));
  });

  return { stations, workInProgress, estimatedFinishTime, stationUtilization };
}
