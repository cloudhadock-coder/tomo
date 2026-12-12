-- AlterTable
ALTER TABLE "Profile" ADD COLUMN     "interessesAutores" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "interessesGeneros" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "promocoes" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "autor" TEXT NOT NULL,
    "generos" TEXT[],
    "descricao" TEXT NOT NULL,
    "capaUrl" TEXT,
    "isbn" TEXT,
    "precoPromocional" DECIMAL(10,2),
    "criadoEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promocoes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "promocoes_lidas" (
    "userId" TEXT NOT NULL,
    "promocaoId" TEXT NOT NULL,
    "lidaEm" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "promocoes_lidas_pkey" PRIMARY KEY ("userId","promocaoId")
);

-- CreateIndex
CREATE INDEX "promocoes_lidas_promocaoId_idx" ON "promocoes_lidas"("promocaoId");

-- AddForeignKey
ALTER TABLE "promocoes_lidas" ADD CONSTRAINT "promocoes_lidas_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "promocoes_lidas" ADD CONSTRAINT "promocoes_lidas_promocaoId_fkey" FOREIGN KEY ("promocaoId") REFERENCES "promocoes"("id") ON DELETE CASCADE ON UPDATE CASCADE;
