from datasets import load_dataset
import pandas as pd
import json
import random
import os

dataset = load_dataset("nvidia/Nemotron-Personas-Korea")
df = dataset["train"].to_pandas()

print("=== 컬럼 목록 ===")
print(df.columns.tolist())
print("\n=== 샘플 2개 ===")
print(df.head(2).to_dict())
print(f"\n총 행 수: {len(df)}")

# 페르소나 텍스트 컬럼 자동 탐지 (가장 긴 텍스트 컬럼)
text_col = max(
    [c for c in df.columns if df[c].dtype == object],
    key=lambda c: df[c].str.len().mean()
)
print(f"\n페르소나 텍스트 컬럼: {text_col}")

SEGMENTS = {
    "2030_직장인": ["직장인", "회사원", "사무직", "20대", "30대", "직장"],
    "4050_맞벌이": ["맞벌이", "40대", "50대", "부부", "기혼", "자녀"],
    "60대_시니어": ["60대", "시니어", "은퇴", "노인", "어르신", "60"],
    "MZ_프리랜서": ["프리랜서", "MZ", "재택", "독립", "창작", "디자이너", "개발자"],
    "2030_1인가구": ["1인가구", "혼자", "싱글", "자취", "독립", "20대", "30대"],
    "고소득_전문직": ["의사", "변호사", "전문직", "고소득", "임원", "CEO", "CTO"],
}

def classify(text: str):
    text_lower = str(text).lower()
    for segment, keywords in SEGMENTS.items():
        if any(kw in text_lower for kw in keywords):
            return segment
    return None

df["segment"] = df[text_col].apply(classify)

classified = df[df["segment"].notna()]
unclassified = df[df["segment"].isna()]

print("\n=== 세그먼트별 분류 결과 ===")
print(classified["segment"].value_counts())
print(f"미분류: {len(unclassified)}")

result = {seg: [] for seg in SEGMENTS}

for seg in SEGMENTS:
    pool = classified[classified["segment"] == seg][text_col].tolist()
    sampled = random.sample(pool, min(100, len(pool)))
    result[seg] = sampled

# 부족한 세그먼트를 미분류 데이터로 보충
unclassified_pool = unclassified[text_col].tolist()
random.shuffle(unclassified_pool)
extra_idx = 0

for seg in SEGMENTS:
    deficit = 100 - len(result[seg])
    if deficit > 0 and extra_idx < len(unclassified_pool):
        extra = unclassified_pool[extra_idx:extra_idx + deficit]
        result[seg].extend(extra)
        extra_idx += len(extra)
        print(f"  {seg}: 미분류에서 {len(extra)}개 보충 → 총 {len(result[seg])}개")

os.makedirs("data", exist_ok=True)
with open("data/personas.json", "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2)

print("\n[완료] data/personas.json 저장 완료")
for seg, items in result.items():
    print(f"  {seg}: {len(items)}개")
