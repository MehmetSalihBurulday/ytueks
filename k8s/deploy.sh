#!/bin/bash
set -e

# ─── YTÜ Ekstrem Sporlar — Kubernetes Deploy Script ───

NAMESPACE="ytu-ekstrem"
IMAGE_NAME="ytu-ekstrem-sporlar"
IMAGE_TAG="${1:-latest}"

echo "==> Docker image build ediliyor: ${IMAGE_NAME}:${IMAGE_TAG}"
docker build -t "${IMAGE_NAME}:${IMAGE_TAG}" .

# Eğer uzak registry kullanıyorsanız:
# docker tag "${IMAGE_NAME}:${IMAGE_TAG}" registry.example.com/${IMAGE_NAME}:${IMAGE_TAG}
# docker push registry.example.com/${IMAGE_NAME}:${IMAGE_TAG}

echo "==> Kubernetes kaynaklari uygulaniyor..."
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/secrets.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/postgres.yaml

echo "==> PostgreSQL'in hazır olması bekleniyor..."
kubectl -n "${NAMESPACE}" rollout status deployment/postgres --timeout=120s

kubectl apply -f k8s/app.yaml
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/hpa.yaml

echo "==> App deployment bekleniyor..."
kubectl -n "${NAMESPACE}" rollout status deployment/ytu-ekstrem-app --timeout=120s

echo ""
echo "✓ Deploy tamamlandi!"
echo "  Namespace : ${NAMESPACE}"
echo "  Pods      : kubectl get pods -n ${NAMESPACE}"
echo "  Services  : kubectl get svc -n ${NAMESPACE}"
echo "  Logs      : kubectl logs -n ${NAMESPACE} -l app=ytu-ekstrem-app -f"
