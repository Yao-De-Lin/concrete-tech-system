import { GoogleGenAI, Type } from "@google/genai";
import { ConcreteMix, OptimizationSuggestion, SensitivityPoint } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function predictStrength(mix: Omit<ConcreteMix, 'id' | 'timestamp' | 'predictedStrength' | 'analysis' | 'sensitivity' | 'optimizations'>): Promise<{ 
  strength: number; 
  analysis: string;
  sensitivity: { parameter: string; data: SensitivityPoint[] };
  optimizations: OptimizationSuggestion[];
}> {
  const prompt = `
    作为混凝土材料科学专家，请根据以下配比预测其 ${mix.age} 天后的抗压强度（单位：MPa），并提供详细分析。
    
    配比数据 (kg/m³):
    - 水泥 (Cement): ${mix.cement}
    - 高炉渣 (Slag): ${mix.slag}
    - 粉煤灰 (Fly Ash): ${mix.ash}
    - 水 (Water): ${mix.water}
    - 高效减水剂 (Superplasticizer): ${mix.superplasticizer}
    - 粗骨料 (Coarse Aggregate): ${mix.coarseAggregate}
    - 细骨料 (Fine Aggregate): ${mix.fineAggregate}
    - 龄期 (Age): ${mix.age} 天
    
    请输出 JSON 格式：
    {
      "strength": 数字 (MPa),
      "analysis": "详细的科学分析",
      "sensitivity": {
        "parameter": "选择一个对当前配比强度影响最显著的参数名称（中文）",
        "data": [
          {"value": 变化值1, "strength": 预测强度1},
          {"value": 变化值2, "strength": 预测强度2},
          {"value": 变化值3, "strength": 预测强度3},
          {"value": 变化值4, "strength": 预测强度4},
          {"value": 变化值5, "strength": 预测强度5}
        ]
      },
      "optimizations": [
        {
          "parameter": "参数名称",
          "current": 当前值,
          "suggested": 建议优化值,
          "reason": "优化理由"
        }
      ]
    }
    
    注意：sensitivity.data 应该展示该参数在当前值附近波动时强度的变化趋势。
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            strength: { type: Type.NUMBER },
            analysis: { type: Type.STRING },
            sensitivity: {
              type: Type.OBJECT,
              properties: {
                parameter: { type: Type.STRING },
                data: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      value: { type: Type.NUMBER },
                      strength: { type: Type.NUMBER },
                    },
                    required: ["value", "strength"],
                  },
                },
              },
              required: ["parameter", "data"],
            },
            optimizations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  parameter: { type: Type.STRING },
                  current: { type: Type.NUMBER },
                  suggested: { type: Type.NUMBER },
                  reason: { type: Type.STRING },
                },
                required: ["parameter", "current", "suggested", "reason"],
              },
            },
          },
          required: ["strength", "analysis", "sensitivity", "optimizations"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    return {
      strength: result.strength || 0,
      analysis: result.analysis || "无法生成分析",
      sensitivity: result.sensitivity,
      optimizations: result.optimizations || [],
    };
  } catch (error) {
    console.error("Prediction error:", error);
    return {
      strength: Math.round((mix.cement * 0.12 + mix.age * 0.4) * 10) / 10,
      analysis: "（离线模式）基于基础公式计算的估算值。",
      sensitivity: {
        parameter: "水泥",
        data: [
          { value: mix.cement * 0.8, strength: 25 },
          { value: mix.cement * 0.9, strength: 28 },
          { value: mix.cement, strength: 32 },
          { value: mix.cement * 1.1, strength: 35 },
          { value: mix.cement * 1.2, strength: 38 },
        ]
      },
      optimizations: [
        { parameter: "水灰比", current: +(mix.water / mix.cement).toFixed(2), suggested: 0.45, reason: "适当降低水灰比可显著提升后期强度。" }
      ]
    };
  }
}
