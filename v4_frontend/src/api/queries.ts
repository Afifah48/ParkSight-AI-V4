import { useQuery } from '@tanstack/react-query';
import { 
  fetchKpis, 
  fetchHotspots, 
  fetchEmerging, 
  fetchOffenders, 
  fetchRecommendations, 
  fetchRoutes, 
  fetchRoiPredict 
} from './client';

export const useKpis = () => {
  return useQuery({
    queryKey: ['kpis'],
    queryFn: fetchKpis,
  });
};

export const useHotspots = (station?: string, band?: string) => {
  return useQuery({
    queryKey: ['hotspots', station, band],
    queryFn: () => fetchHotspots(station, band),
  });
};

export const useEmerging = (status: string = 'Emerging') => {
  return useQuery({
    queryKey: ['emerging', status],
    queryFn: () => fetchEmerging(status),
  });
};

export const useOffenders = (top_n: number = 20) => {
  return useQuery({
    queryKey: ['offenders', top_n],
    queryFn: () => fetchOffenders(top_n),
  });
};

export const useRecommendations = (station?: string) => {
  return useQuery({
    queryKey: ['recommendations', station],
    queryFn: () => fetchRecommendations(station),
  });
};

export const useRoutes = (station?: string) => {
  return useQuery({
    queryKey: ['routes', station],
    queryFn: () => fetchRoutes(station),
  });
};

export const useRoiPredict = (officers: number, intensity: number) => {
  return useQuery({
    queryKey: ['roiPredict', officers, intensity],
    queryFn: () => fetchRoiPredict(officers, intensity),
  });
};
