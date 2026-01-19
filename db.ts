
import { AnalysisResult } from './types';

const DB_NAME = 'flora_guard_db';

export const db = {
  async getAllRecords(): Promise<AnalysisResult[]> {
    const data = localStorage.getItem(DB_NAME);
    return data ? JSON.parse(data) : [];
  },

  async saveRecord(record: AnalysisResult): Promise<void> {
    const records = await this.getAllRecords();
    const existingIndex = records.findIndex(r => r.id === record.id);
    
    if (existingIndex > -1) {
      records[existingIndex] = record;
    } else {
      records.unshift(record);
    }
    
    localStorage.setItem(DB_NAME, JSON.stringify(records));
  },

  async deleteRecord(id: string): Promise<void> {
    const records = await this.getAllRecords();
    const filtered = records.filter(r => r.id !== id);
    localStorage.setItem(DB_NAME, JSON.stringify(filtered));
  },

  async exportDatabase(): Promise<void> {
    const records = await this.getAllRecords();
    const dataStr = JSON.stringify(records, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,' + encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `floraguard_archive_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
    linkElement.remove();
  },

  async importDatabase(jsonString: string): Promise<boolean> {
    try {
      const importedRecords = JSON.parse(jsonString) as AnalysisResult[];
      if (!Array.isArray(importedRecords)) return false;

      const currentRecords = await this.getAllRecords();
      
      // Merge logic: prefer imported records for the same ID
      const mergedMap = new Map();
      currentRecords.forEach(r => mergedMap.set(r.id, r));
      importedRecords.forEach(r => mergedMap.set(r.id, r));
      
      const finalRecords = Array.from(mergedMap.values()).sort((a, b) => b.timestamp - a.timestamp);
      localStorage.setItem(DB_NAME, JSON.stringify(finalRecords));
      return true;
    } catch (e) {
      console.error("Failed to import database:", e);
      return false;
    }
  }
};
