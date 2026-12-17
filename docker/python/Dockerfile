ARG PYTHON_VERSION
ARG TESSERACT_VERSION

# Build context: repository root (so vendor/page-ocr and vendor/source-extract can be copied).

# Debian ships Tesseract 5.5.0 only; build the upstream release on the same base image
FROM python:${PYTHON_VERSION} AS tesseract-build
ARG TESSERACT_VERSION
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    cmake \
    pkg-config \
    curl \
    ca-certificates \
    libleptonica-dev \
    && rm -rf /var/lib/apt/lists/*
RUN curl -fsSL "https://github.com/tesseract-ocr/tesseract/archive/refs/tags/${TESSERACT_VERSION}.tar.gz" \
      | tar -xz -C /tmp && \
    cmake -S "/tmp/tesseract-${TESSERACT_VERSION}" -B /tmp/tesseract-build \
      -DCMAKE_BUILD_TYPE=Release \
      -DCMAKE_INSTALL_PREFIX=/usr/local \
      -DBUILD_SHARED_LIBS=ON \
      -DBUILD_TRAINING_TOOLS=OFF \
      -DBUILD_TESTS=OFF \
      -DGRAPHICS_DISABLED=ON \
      -DDISABLE_ARCHIVE=ON \
      -DDISABLE_CURL=ON && \
    cmake --build /tmp/tesseract-build -j"$(nproc)" && \
    DESTDIR=/opt/tesseract cmake --install /tmp/tesseract-build

FROM python:${PYTHON_VERSION}

# Install system dependencies for OCR, image processing and numerical libraries
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    pkg-config \
    git \
    gfortran \
    libopenblas-dev \
    libblas-dev \
    liblapack-dev \
    libgomp1 \
    libgl1 \
    libgtk2.0-dev \
    libgtk-3-dev \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    libleptonica6 \
    tesseract-ocr-osd \
    tesseract-ocr-eng \
    tesseract-ocr-fra \
    tesseract-ocr-deu \
    tesseract-ocr-ces \
    tesseract-ocr-pol \
    tesseract-ocr-ukr \
    tesseract-ocr-rus \
    tesseract-ocr-jpn \
    tesseract-ocr-chi-sim \
    tesseract-ocr-chi-tra \
    poppler-utils \
    djvulibre-bin \
    ghostscript \
    default-jre-headless \
    libjpeg-dev \
    libpng-dev \
    zlib1g-dev \
    wget \
    curl \
    ca-certificates \
    && rm -rf /var/lib/apt/lists/*

COPY --from=tesseract-build /opt/tesseract/usr/local/ /usr/local/
RUN ldconfig && tesseract --version

# Surya 0.23 drives recognition through llama.cpp's llama-server (CPU ubuntu x64 build).
ARG LLAMA_CPP_RELEASE=b12061
RUN curl -fsSL \
      "https://github.com/ggml-org/llama.cpp/releases/download/${LLAMA_CPP_RELEASE}/llama-${LLAMA_CPP_RELEASE}-bin-ubuntu-x64.tar.gz" \
      | tar -xz -C /opt && \
    mv /opt/llama-${LLAMA_CPP_RELEASE} /opt/llama-cpp && \
    ln -sf /opt/llama-cpp/llama-server /usr/local/bin/llama-server && \
    llama-server --version

# Set working directory
WORKDIR /app

# Copy pyproject and requirements (from python/ in the repo root context)
COPY python/pyproject.toml python/poetry.lock* ./

# Install Poetry
ENV POETRY_HOME="/opt/poetry"
ENV PATH="$POETRY_HOME/bin:$PATH"
RUN curl -sSL https://install.python-poetry.org | POETRY_HOME=/opt/poetry python - && \
    poetry --version

# Configure Poetry to install into the system environment and install
# (disables virtualenv creation so packages are available globally inside the image)
# Install dev dependencies as well so the image is test-ready (pytest/black/isort etc.)
# Increase timeout and add retries for large packages like opencv-python
RUN poetry config virtualenvs.create false --local && \
    poetry config installer.max-workers 10 && \
    pip config set global.timeout 600 && \
    pip config set global.retries 5 && \
    poetry install --no-root --no-interaction --no-ansi || \
    (echo "Retrying installation..." && poetry install --no-root --no-interaction --no-ansi)

# page-ocr local engine (Surya VLM via llama-server). Poetry cannot resolve
# torch/triton for Python 3.14 — install via pip.
RUN pip install --no-cache-dir \
      --timeout 600 \
      --retries 5 \
      "torch==2.15.0" \
      --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir \
      --timeout 600 \
      --retries 5 \
      "surya-ocr==0.23.0" \
      "modal>=1.6,<2" \
      "ElMD==0.5.15"
    # surya-ocr pins pillow>=10.2,<11; leave that version (do not force Pillow 12).
    # modal>=1.6: Python 3.14 client (0.x raises on 3.14); tokens via env only.

# source-extract API stack (FastAPI) — baked here so source-extractor does not
# pip-install on every container start (avoids PyPI/DNS 502 crash-loops).
RUN     pip install --no-cache-dir \
      --timeout 600 \
      --retries 5 \
      "xlrd==2.0.2" \
      "fastapi>=0.115" \
      "uvicorn[standard]>=0.32" \
      "pydantic-settings>=2.0" \
      "sse-starlette>=2.0" \
      "python-multipart>=0.0.9" \
      "httpx>=0.27" \
      "PyJWT>=2.8"

# App adapters + vendor libraries (baked into the image for production; still overridable by compose mounts in dev)
COPY python/src/ /app/src/
COPY python/tests/ /app/tests/
COPY vendor/page-ocr/src/ /app/vendor/page-ocr/src/
COPY vendor/source-extract/src/ /app/vendor/source-extract/src/

# Create necessary directories
RUN mkdir -p /app/shared/sources /app/shared/processed /app/reports

# App adapters + vendor libraries (page-ocr, source-extract)
ENV PYTHONPATH="/app/src:/app/vendor/page-ocr/src:/app/vendor/source-extract/src:${PYTHONPATH}"
ENV PYTHONUNBUFFERED=1
ENV TESSDATA_PREFIX=/usr/share/tesseract-ocr/5/tessdata
ENV LLAMA_CPP_BINARY=/opt/llama-cpp/llama-server
ENV LD_LIBRARY_PATH=/opt/llama-cpp

# Default command
CMD ["tail", "-f", "/dev/null"]
