# Vantage analytics library (C++).
#
# Build the static library and the test binary:
#     make test      # build + run the tests
#     make lib       # build build/libvantage_analytics.a only
#     make clean     # remove build/
#
# Requires g++ with C++17 support. No third-party dependencies.

CXX ?= g++
CXXFLAGS ?= -std=c++17 -O2 -Wall -Wextra -Werror
INC := -Iinclude

SRC := src/analytics.cpp
OBJ := build/analytics.o
LIB := build/libvantage_analytics.a
TEST_BIN := build/analytics_test

.PHONY: all lib test clean

all: lib

lib: $(LIB)

$(LIB): $(OBJ)
	ar rcs $@ $^

$(OBJ): $(SRC) include/vantage/analytics.hpp
	@mkdir -p build
	$(CXX) $(CXXFLAGS) $(INC) -c $< -o $@

test: $(TEST_BIN)
	./$(TEST_BIN)

$(TEST_BIN): $(LIB) tests/analytics_test.cpp
	$(CXX) $(CXXFLAGS) $(INC) tests/analytics_test.cpp -Lbuild -lvantage_analytics -o $@

clean:
	rm -rf build
