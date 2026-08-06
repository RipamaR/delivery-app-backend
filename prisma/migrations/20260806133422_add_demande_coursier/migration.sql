-- CreateTable
CREATE TABLE "DemandeCoursier" (
    "id" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "livreurId" TEXT,
    "description" TEXT NOT NULL,
    "adresseRamassage" TEXT NOT NULL,
    "latitudeRamassage" DOUBLE PRECISION NOT NULL,
    "longitudeRamassage" DOUBLE PRECISION NOT NULL,
    "adresseLivraison" TEXT NOT NULL,
    "latitudeLivraison" DOUBLE PRECISION NOT NULL,
    "longitudeLivraison" DOUBLE PRECISION NOT NULL,
    "telephoneContact" TEXT NOT NULL,
    "nomContact" TEXT,
    "statut" TEXT NOT NULL DEFAULT 'EN_ATTENTE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DemandeCoursier_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "DemandeCoursier" ADD CONSTRAINT "DemandeCoursier_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DemandeCoursier" ADD CONSTRAINT "DemandeCoursier_livreurId_fkey" FOREIGN KEY ("livreurId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
