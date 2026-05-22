from pyspark.sql import SparkSession
from pyspark.sql.functions import col, sum as spark_sum, count, month, year, explode, from_json
from pyspark.sql.types import ArrayType, StructType, StructField, StringType, IntegerType, DoubleType
import json
import os

OUTPUT_DIR = "/spark-output"
os.makedirs(OUTPUT_DIR, exist_ok=True)

spark = SparkSession.builder \
    .appName("HumusReportes") \
    .master("local[*]") \
    .config("spark.jars", "/spark-job/mysql-connector.jar") \
    .config("spark.driver.extraJavaOptions", "-Dfile.encoding=UTF-8") \
    .config("spark.executor.extraJavaOptions", "-Dfile.encoding=UTF-8") \
    .getOrCreate()

spark.sparkContext.setLogLevel("WARN")

JDBC_URL = "jdbc:mysql://humus_mysql:3306/humus?useUnicode=true&characterEncoding=UTF-8"
JDBC_PROPS = {
    "user": "root",
    "password": "clavesql",
    "driver": "com.mysql.cj.jdbc.Driver"
}

print("Leyendo ordenes de MySQL...")
ordenes = spark.read.jdbc(url=JDBC_URL, table="ordenes", properties=JDBC_PROPS)
ordenes.cache()

item_schema = ArrayType(StructType([
    StructField("nombre", StringType()),
    StructField("precio", DoubleType()),
    StructField("cantidad", IntegerType())
]))

from pyspark.sql.functions import udf
from pyspark.sql.types import StringType
import codecs

def decode_unicode(s):
    if s is None:
        return s
    try:
        return s.encode('utf-8').decode('unicode_escape').encode('latin1').decode('utf-8')
    except:
        return s

decode_udf = udf(decode_unicode, StringType())

ordenes_items = ordenes.withColumn("item", explode(from_json(col("items"), item_schema)))
ordenes_items = ordenes_items.withColumn("item_nombre", decode_udf(col("item.nombre")))

print("Calculando top productos...")
top_productos = ordenes_items.groupBy("item_nombre") \
    .agg(
        spark_sum("item.cantidad").alias("unidades"),
        spark_sum(col("item.precio") * col("item.cantidad")).alias("ingresos")
    ) \
    .orderBy(col("ingresos").desc()).limit(5).collect()

with open(f"{OUTPUT_DIR}/top_productos.json", "w", encoding="utf-8") as f:
    json.dump([{
        "producto": r["item_nombre"],
        "unidades": int(r["unidades"]),
        "ingresos": round(float(r["ingresos"]), 2)
    } for r in top_productos], f, ensure_ascii=False)

print("Calculando top categorias...")
top_cats = ordenes_items.groupBy("item_nombre") \
    .agg(spark_sum(col("item.precio") * col("item.cantidad")).alias("ingresos")) \
    .orderBy(col("ingresos").desc()).limit(5).collect()

with open(f"{OUTPUT_DIR}/top_categorias.json", "w", encoding="utf-8") as f:
    json.dump([{
        "category": r["item_nombre"],
        "ingresos": round(float(r["ingresos"]), 2)
    } for r in top_cats], f, ensure_ascii=False)

print("Calculando tendencia mensual...")
ordenes_fecha = ordenes \
    .withColumn("mes", month("fecha_creacion")) \
    .withColumn("anio", year("fecha_creacion"))

por_mes = ordenes_fecha.groupBy("anio", "mes") \
    .agg(
        spark_sum("precio_total").alias("ingresos"),
        count("id").alias("ordenes")
    ) \
    .orderBy("anio", "mes").collect()

with open(f"{OUTPUT_DIR}/por_mes.json", "w", encoding="utf-8") as f:
    json.dump([{
        "periodo": f"{r['anio']}-{str(r['mes']).zfill(2)}",
        "ingresos": round(float(r["ingresos"]), 2),
        "ordenes": int(r["ordenes"])
    } for r in por_mes], f, ensure_ascii=False)

print("Calculando metodos de pago...")
pago = ordenes.groupBy("metodo_pago") \
    .agg(count("id").alias("total")) \
    .orderBy(col("total").desc()).collect()

with open(f"{OUTPUT_DIR}/metodos_pago.json", "w", encoding="utf-8") as f:
    json.dump([{
        "metodo": r["metodo_pago"],
        "total": int(r["total"])
    } for r in pago], f, ensure_ascii=False)

print("Calculando top clientes...")
top_clientes = ordenes.groupBy("nombre_cliente") \
    .agg(
        spark_sum("precio_total").alias("ingresos"),
        count("id").alias("ordenes")
    ) \
    .orderBy(col("ingresos").desc()).limit(5).collect()

with open(f"{OUTPUT_DIR}/por_region.json", "w", encoding="utf-8") as f:
    json.dump([{
        "region": r["nombre_cliente"],
        "ingresos": round(float(r["ingresos"]), 2),
        "ordenes": int(r["ordenes"])
    } for r in top_clientes], f, ensure_ascii=False)

print("Calculando resumen...")
total_row = ordenes.agg(
    spark_sum("precio_total").alias("total"),
    count("id").alias("ordenes")
).collect()[0]

with open(f"{OUTPUT_DIR}/resumen.json", "w", encoding="utf-8") as f:
    json.dump({
        "total_ingresos": round(float(total_row["total"]), 2),
        "total_ordenes": int(total_row["ordenes"])
    }, f, ensure_ascii=False)

spark.stop()
print("Todos los reportes generados en /spark-output")
